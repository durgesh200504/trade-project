const express=require('express');
const auth=require('./auth/authentication');
const pool=require("./database/postgres");
const {Queue,QueueEvents}=require("bullmq");
const jwt=require('jsonwebtoken');
const startWorker=require('./worker');
const app=express();
const port=Number(process.env.PORT) || 3000;
const connection={
        host:process.env.REDIS_HOST || 'localhost',
        port:Number(process.env.REDIS_PORT) || 6379
    }

app.use(express.json());
app.use((req,res,next)=>{
    res.header('Access-Control-Allow-Origin','*');
    res.header('Access-Control-Allow-Headers','Content-Type, Authorization');
    res.header('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    if(req.method==='OPTIONS') return res.sendStatus(204);
    next();
});
const queue=new Queue('tradequeue',connection)
const queueEvents=new QueueEvents('tradequeue',connection)
const dashboardClients=new Set()
startWorker()
async function addtradequeue(data){
    const job=await queue.add('tradejob',data,{attempts:1})
    return job;
}

function sendDashboardEvent(client,event,payload){
    if(client.res.destroyed || client.res.writableEnded) return
    client.res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)
}

queueEvents.on('completed',async({jobId})=>{
    try{
        const result=await pool.query(
            'SELECT email,data FROM bse_data WHERE jobid=$1',
            [jobId]
        )
        if(result.rows.length===0) return

        const {email,data}=result.rows[0]
        for(const client of dashboardClients){
            if(client.email===email) sendDashboardEvent(client,'trades',{jobid:jobId,data})
        }
    }catch(error){
        console.error(`Unable to broadcast completed BSE job ${jobId}:`,error)
    }
})

queueEvents.on('failed',async({jobId,failedReason})=>{
    try{
        const job=await queue.getJob(jobId)
        if(!job) return
        for(const client of dashboardClients){
            if(client.email===job.data.email){
                sendDashboardEvent(client,'pull-error',{
                    jobid:jobId,
                    error:failedReason || 'BSE trade pull failed',
                })
            }
        }
    }catch(error){
        console.error(`Unable to broadcast failed BSE job ${jobId}:`,error)
    }
})

app.use("/api/auth",auth);
app.use(async (req, res, next) => {
    const authHeader=req.headers.authorization;
    const token=authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.body?.token;
    if(token != null){
        const decoded=jwt.verify(token,process.env.JWT_SECRET);
        const user=await pool.query('SELECT * FROM users WHERE id=$1',[decoded.id]);
        req.user=user.rows[0];
        next();
    }else{
        res.status(401).json({error:'Authentication required'})
    }
})

app.get('/api/dashboard/stream',async(req,res,next)=>{
    let client
    let heartbeat
    try {
        const previous=await pool.query(
            'SELECT jobid,data FROM bse_data WHERE email=$1 ORDER BY created_at DESC LIMIT 1',
            [req.user.email]
        );

        res.status(200);
        res.setHeader('Content-Type','text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control','no-cache, no-transform');
        res.setHeader('Connection','keep-alive');
        res.setHeader('X-Accel-Buffering','no');
        res.flushHeaders();

        client={res,email:req.user.email}
        dashboardClients.add(client)
        res.on('close',()=>{
            dashboardClients.delete(client)
            clearInterval(heartbeat)
        })
        heartbeat=setInterval(()=>{
            if(!res.destroyed && !res.writableEnded) res.write(': keep-alive\n\n')
        },15000)

        sendDashboardEvent(client,'snapshot',{
            name:req.user.name,
            email:req.user.email,
            jobid:previous.rows[0]?.jobid ?? null,
            data:previous.rows[0]?.data ?? null,
        })

        const job=await addtradequeue({
            requestedBy:req.user.name,
            email:req.user.email,
            id:req.user.id,
        })
        sendDashboardEvent(client,'pull-started',{jobid:job.id})
    } catch(error) {
        if(client){
            sendDashboardEvent(client,'pull-error',{error:'Unable to start the BSE data pull'})
            client.res.end()
        }else{
            next(error)
        }
    }
})

app.listen(port,()=>console.log(`Server running on http://localhost:${port}`));
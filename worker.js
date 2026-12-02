const {Worker}=require("bullmq")
const {bsefetchdata}=require('./fetch')
const pool=require("./database/postgres")

const tradesUrl=process.env.BSE_TRADES_URL || "http://localhost:4000/getTrades"

function startWorker(){
    const tradeWorker=new Worker('tradequeue',async(job)=>{
        const data=await bsefetchdata(tradesUrl)
        await pool.query(
            'INSERT INTO bse_data (requestedby,email,jobid,data) VALUES ($1,$2,$3,$4::jsonb) RETURNING *',
            [job.data.requestedBy,job.data.email,job.id,JSON.stringify(data)]
        )
        return {
            receivedRows:Array.isArray(data) ? data.length : Array.isArray(data?.trades) ? data.trades.length : null,
        }
    },{
        connection:{
            host:process.env.REDIS_HOST || 'localhost',
            port:Number(process.env.REDIS_PORT) || 6379,
        },
    })

    tradeWorker.on('failed',(job,error)=>{
        console.error(`BSE job ${job?.id || 'unknown'} failed:`,error.message)
    })

    return tradeWorker
}

if(require.main===module){
    startWorker()
}

module.exports=startWorker

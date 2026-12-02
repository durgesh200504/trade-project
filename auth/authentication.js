const app=require('express').Router();
const pool=require('../database/postgres');
const generatetoken = require('./token');
const jwt = require('jsonwebtoken');
const bcrypt=require('bcrypt');
app.post('/Signup',async(req,res)=>{
    const {email,name,password}=req.body || {};
    if(typeof email!=='string' || typeof name!=='string' || typeof password!=='string'){
        return res.status(400).json({error:'Name, email, and password are required'});
    }
    try{
        const hashedPassword=await bcrypt.hash(password,10);
        const newUser=await pool.query('INSERT INTO users (email,name,password) VALUES ($1,$2,$3) RETURNING *',[email,name,hashedPassword]);
        const token=generatetoken({id:newUser.rows[0].id,email:newUser.rows[0].email});
        res.status(201).json({
            user:{
                id:newUser.rows[0].id,
                email:newUser.rows[0].email,
                name:newUser.rows[0].name,
            },
            token,
        });
    } catch(err){
        console.error('Signup failed:',err);
        if(err.code==='23505'){
            return res.status(409).json({error:'An account with this email already exists'});
        }
        if(
            err.code==='28P01' ||
            err.code==='3D000' ||
            err.code==='ECONNREFUSED' ||
            /password authentication failed|password must be (a )?(non-empty )?string/i.test(err.message)
        ){
            return res.status(503).json({
                error:'Database connection failed. Check PostgreSQL settings (PGUSER, PGPASSWORD, PGDATABASE, PGHOST).',
            });
        }
        if(err.code==='42P01'){
            return res.status(503).json({error:'The users table was not found in the configured PostgreSQL database'});
        }
        res.status(500).json({error:'Unable to create account'});
    }
})
app.use(async(req,res,next)=>{
    const {token}=req.body;
    if(token != null){
        const decoded=jwt.verify(token,process.env.JWT_SECRET);
        const user=await pool.query('SELECT * FROM users WHERE id=$1',[decoded.id]);
        res.status(200).json({user:user.rows[0]});
    }else{
        next();
    }
})
app.post('/Login',async(req,res)=>{
    const {email,password}=req.body;
    try{
        const user=await pool.query('SELECT * FROM users WHERE email=$1',[email]);
        if(user.rows.length!==0&&await bcrypt.compare(password,user.rows[0].password)){
            const token=generatetoken({id:user.rows[0].id,email:user.rows[0].email});
            res.status(200).json({user:user.rows[0],token:token});
        } else {
            res.status(401).json({error:'Invalid credentials'});
        }

    }catch(err){
        res.status(500).json({error:err.message});
    }
})

module.exports=app;
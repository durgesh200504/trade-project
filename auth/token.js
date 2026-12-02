const webtoken=require('jsonwebtoken');
const secret=process.env.JWT_SECRET;

if(!secret){
    throw new Error('JWT_SECRET must be set before starting the backend')
}

function generatetoken(payload){
    const token=webtoken.sign(payload,secret,{expiresIn:'7d'})
    return token;
}
module.exports=generatetoken;

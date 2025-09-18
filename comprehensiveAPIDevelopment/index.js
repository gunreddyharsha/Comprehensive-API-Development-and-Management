const express=require("express")
const sqlite=require("sqlite")
const path=require("path")
const sqlite3=require("sqlite3")
const app=express()
const bcrypt=require("bcryptjs")
const jwt = require('jsonwebtoken')
app.use(express.json())
const {open}=require("sqlite")
const dbpath=path.join(__dirname,"users.db")
let  db=null 
const initilizingtoDatabase=async ()=>{
    try{
     db=await open({
       filename:dbpath,
       driver:sqlite3.Database
    }) 
    await db.exec(`
        CREATE TABLE IF NOT EXISTS USER(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        password TEXT NOT NULL,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
    app.listen(3000,()=>{console.log("sever is connected")})
    }catch(err){
        console.log(err.message)
    }
   
}
initilizingtoDatabase()
function authenticateToken(request, response, next) {
  let jwtToken
  const authHeader = request.headers['authorization']
  
  if (authHeader !== undefined) {
    jwtToken = authHeader.split(' ')[1]
  }
  console.log("hi",jwtToken)
  if (jwtToken === undefined) {
    response.status(401)
    response.send('Invalid JWT Token')
  } else {
    jwt.verify(jwtToken, 'my_security_key', async (error, payload) => {
      if (error) {
        response.status(401)
        response.send('Invalid JWT Token')
      } else {
        next()
      }
    })
  }
}
app.post("/login",authenticateToken,async (req ,res)=>{
   let {email,password}=req.body 
   try{
   let loginquery=`SELECT * FROM USER WHERE email='${email}'`
   const data=await db.get(loginquery)
   //console.log(data)
   if (data===undefined){
    res.status(400).json({
        status:"400",
        message:"no user found"
    })
   }
   else{
    //console.log(data)
    console.log(data.password,password)
    let passwordCorrect=await bcrypt.compare(password,data.password)
   
    if(passwordCorrect){
        let payload={email:email}
        let jwttoken=jwt.sign(payload,"my_security_key")
        console.log("hello",jwttoken)
      res.status(200).json({
        status:"200",
        message:"login successful"
    })
    }
    else{
         res.status(400).json({
        status:"400",
        message:"password incorrect"
    })
    }
    
   }
   }catch(err){
        console.log(err.message)
         res.status(404).json({
        status:"failure to login",
        message:err.messge
    })
    }
   
})
app.post("/register",authenticateToken,async (req,res)=>{
      let details=req.body 
    let {name,email,phone,password}=details 
    try{ 
  const query=`SELECT * FROM USER WHERE email='${email}'`
   const logindata=await db.get(query)
   let hashcode=await bcrypt.hash(password,10)
   console.log(logindata)

   if (logindata===undefined){

     let insertQuery=`INSERT INTO USER (name,email,phone,password) VALUES ('${name}','${email}','${phone}','${hashcode}')`  
    let data=await db.run(insertQuery)
     res.status(200).json({
        status:"success",
        message:"register successfull",
        })
   }
   else{
    res.status(400).json({
        status:"failure",
        message:"user already registered"
        })
   }   
    }catch(err){
        console.log(err.message)
         res.status(404).json({
        status:"failure to login",
        message:err.messge
    })
    }
   
})

app.get("/",authenticateToken,async (req,res)=>{
    try{
        let getdataQuery=`SELECT * FROM USER`
        let data=await db.all(getdataQuery)
        res.status(200).json({
             status:"success",
        message:"get the data",
        data
        })
    }
    catch(err){
        res.status(404).json({
        status:"failure",
        message:err.messge
    })
    }
})
app.get("/user/:usrId",authenticateToken,async (req,res)=>{
    let {usrId}=req.params 
    console.log(usrId)
    try{
        let userQuery=`SELECT * FROM USER WHERE id='${usrId}'`
        let data=await db.get(userQuery)
        console.log(data)
        if(data!==undefined){
        res.status(200).json({
            status:"success",
            message:"get specific user",
            data
        })
        }
        else{
           res.status(400).json({
        status:"400",
        message:"no user found"
    })
        }
       
    }catch(err){
         res.status(404).json({
        status:"failure",
        message:err.messge
    })
    }
})
app.put("/user/update/:id",authenticateToken,async (req,res)=>{
    let {id}=req.params 
    let details=req.body 
    let {name,email,phone,password}=details 
    try{
      const query=`SELECT * FROM USER WHERE email='${email}'`
   const logindata=await db.get(query) 
   if (logindata===undefined){
   res.status(400).json({
        status:"400",
        message:"no user found"
    })
   }
   else{
    let updateQuery=`UPDATE USER SET name='${name}',email='${email}',phone='${phone}',password='${password}' WHERE id='${id}'`
    let data=await db.run(updateQuery)
    res.status(200).json({
        status:"success",
        message:"update successfully",
        data
    })
   }
    }catch(err){
         res.status(404).json({
        status:"failure",
        message:err.messge
    })
    }
    
})
app.delete("/delete/:id",authenticateToken,async (req,res)=>{
    let {id}=req.params 
    try{
        let deleteQuery=`SELECT * FROM USER WHERE id='${id}'`
        await db.run(deleteQuery)
        res.status(200).json({
             status:"success",
        message:"delete successfully",
        })
    }
    catch{
         res.status(404).json({
        status:"failure",
        message:err.messge
    })
    }
})
module.exports=app
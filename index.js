const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
// const e = require("express");
const jwt = require('jsonwebtoken');
const cookieParser = require("cookie-parser");
const app = express();
const port = process.env.PORT || 5000;
require("dotenv").config();
// middlewayer ---------------------
app.use(cors({
  origin: ['http://localhost:5173'],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser())

//  jwt token verify --------------
const verifyToken = (req, res, next) => {
  const token = req.cookies.token
  console.log(token)
  if (!token) {
    return res.status(401).send({ message: 'unauthorized Access' })
  }
  jwt.verify(token, process.env.JWT_ACCESS_SECRET, (err, decoded) => {
    console.log(decoded)
    if (err) {
      return res.status(401).send({
        message: 'unauthorized Access',
        date: new Date()
      })
    }
    req.decoded = decoded
    next()
  })
}

const uri = `mongodb+srv://${process.env.BD_USER}:${process.env.BD_PASS}@cluster0.3036qk8.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const database = client.db("career_job");
    const movies = database.collection("job");
    const applications = client.db("career_job").collection("jobApply");

    // spacific Job data with email-----------------------
    app.get('/JobsApplication', async (req, res) => {
      const email = req.query.email
      const query = {}
      if (email) {
        query.hr_email = email

      }

      const result = await movies.find(query).toArray()
      res.send(result)
    })

    // app.get('/viewJob/:id', async(req, res) => {
    //   const id = req.params.id
    //   const query = {_id: new ObjectId(id)}
    //   const result = await movies.
    // })

    app.get("/job", async (req, res) => {
      const dataColl = movies.find();
      const result = await dataColl.toArray();
      res.send(result);
    });

    // app.get('/jobs', async(req, res) => {
    //   const result = await movies.find().toArray()
    //   res.send(result)
    // })

    app.get("/jobDetails/:id", verifyToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await movies.findOne(query);
      res.send(result);
    });

    // job application data apis
    app.get("/myApplication", async (req, res) => {
      const userEmail = req.query.email;

      const query = {
        email: userEmail,
      };
      const result = await applications.find(query).toArray();
      // console.log(query,req)
      for (const application of result) {
        const id = application.jobId;
        // console.log(jobId);
        const jobQuery = { _id: new ObjectId(id) };
        const job = await movies.findOne(jobQuery);
        // console.log(job);
        if (job) {
          // console.log(`${id}`);

          application.company = job.company;
          application.title = job.title;
          application.company_logo = job.company_logo;
        } else {
          // console.log(`No job found for jobId: ${id}`);
          application.company = "Unknown";
        }
      }

      res.send(result);
    });

    // token genarate---------------------------
    app.post('/jwt', async (req, res) => {
      const { email } = req.body;
      const user = { email }
      const token = jwt.sign(user, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' })
      res.cookie('token', token, {
        httpOnly: true,
        secure: false,
      })
      res.send({ token })
    })


    // Job Add methode-------------------------------------
    app.post('/job', async (req, res) => {
      const jobData = req.body
      const result = await movies.insertOne(jobData)
      res.send(result)
    })

    app.post("/application", async (req, res) => {
      const application = req.body;
      const result = await applications.insertOne(application);
      res.send(result);
    });
    // delete apis----------
    app.delete("/myApplication/:id", async (req, res) => {
      const id = req.params.id
      const query = { _id: new ObjectId(id) }
      const result = await applications.deleteOne(query)
      res.send(result)
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Job protal has been running");
});

app.listen(port, () => {
  console.log(`Job career project is running on port: ${port}`);
});

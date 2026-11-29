//Imports: express, cors, dotenv and mongodb
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

//config file for connection string and debugging
dotenv.config({ path: './config.env' });
console.log('URI:', process.env.MONGODB_URI);
console.log(process.env);

//Static files middleware imports and definiton
import path from 'path';
import { fileURLToPath } from 'url';

const __fileName = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__fileName);

//express server
const app = express();

//Using cors and reads the json format
app.use(cors());
app.use(express.json());

//Middleware Logger = records time, route method and its url
//and requests
app.use((req, res, next) => {
    console.log(
        `[${new Date().toISOString()}] [${req.method}] [${req.url}]`);

        //Passes control to the next handler or middleware
        next();
});

//Static files middleware
app.use('/images', express.static(path.join(__dirname, '/Images')))

//mongodb server connection string
const client = new MongoClient (process.env.MONGODB_URI);

//function for database connection 
async function startServer() {

    try {
        //waits for the database client to connect and shows message in console
        await client.connect();
        console.log('Connected to Database');

        //the port that the server is running on either render's port or 3000
        const PORT = process.env.PORT || 3000;

        //Server listening on port render's updated port or 3000
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        //Error Message
    } catch (error) {
        console.error(error)
    }
}

//Starts Server
startServer();

const lessons = [{
        
    //Music
        id: 11,
        image: "Images/StudentImage-Musi.jpg", 
        subject: "Music",
        location: "Golders Green, Building G, Room G132",
        price: 20,
        spaces: 5,
        description: "Music classes are designed to allow students' to express themselves through music through various instruments and improve on techniques."
    },

    {
        //Graphic Design
        id: 12,
        image: "Images/StudentImage-Graph.jpg", 
        subject: "Graphic Design",
        location: "Golders Green, Building G, Room G112",
        price: 15,
        spaces: 5,
        description: "Graphic classes are designed to allow students' to express themselves creatively, improve design skills using software and eye capturing techniques."
    }
];

//GET: Adding Lesson root and their information inside the database
app.get('/rootLessons', async (req, res) => {

    try {
        //Inserting hardcoded lesson info from frontend
        const db = client.db('lessonsDB');
        const result = await db.collection('lessons')
              .insertMany(lessons);

              //if successful gives me the 
              //amount of lessons and shows it insdie the database
              res.json({
                success: true,
                inserted: result.insertedCount
              });
    //Error
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


//GET: returning Enrolment Number
app.get('/enrolment/M01023728/:lessonid', async (req, res) => {

    try {

        //Lesson Id and database definition
        const lessonId = parseInt(req.params.lessonid);
        const db = client.db('lessonsDB');

        //looks for the lesson within the database collection
        const lesson = await db.collection('lessons')
                       .findOne({ id: lessonId });

        //if lesson does not exist return 404 which shows it doesnt exist
        if (!lesson) {
            return res.status(404).json({
                error:'Lesson not found'
            });
        }

        //if enrolment is successful it returns the id and enrolment number
        //takes away the amount of spaces if people enrolled
        const enrolment = 5 - lesson.spaces;
        res.json({
            lessonId,
            enrolment
        });

        //Error response
    } catch (error) {
        res.status(500).json({
            error: 'Failed to get Enrolment Number'
        });
    }
});


//GET: searching lesson by attribute
app.get('/search/M01023728', async (req, res) => {

    try {

        //database and search query definition
        const db = client.db('lessonsDB');
        const searchTerms = req.query.q;

        //Lesson queries for location, subject, price and spaces
        const lessons = await db.collection('lessons')
                .find({
                    $or: [
                            { 
                                //subject
                                subject: {
                                $regex: searchTerms, $options: 'i'
                            }},
                            { 
                                //location
                                location: {
                                $regex: searchTerms, $options: 'i'
                            }},
                            {
                                //price into string
                                $expr: { $regexMatch: {
                                    input: { $toString: '$price' }, regex: searchTerms
                                }}
                            },
                            {
                                //spaces into string
                                $expr: { $regexMatch: {
                                    input: { $toString: '$spaces' }, regex: searchTerms
                                }}
                            
                            }
                        ]
                        }).toArray();


        //Success, returns lesson query                
        res.json(lessons);  
     
        //Error response
    } catch (error) {
        res.status(500).json({
            error: 'Search failed'
        });
    }
});

//GET: 10 Lessons with their information inside database
app.get('/lessons/M01023728', async (req, res) => {

    try {
        //Database
        const db = client.db('lessonsDB');

        //shows me the amount of documents inside DB and console
        const count = await db.collection('lessons').countDocuments();
        console.log('Documents in lessons:', count);

        //lessons collection
        const lessons = await db.collection('lessons')
        .find({})
        .toArray();

        //if successful responds with lessons
        res.json(lessons);


      //Error response
    } catch (error) {

        //Send status and error message
        res.status(500).json({
            error: error.message
        });
    }
});

//GET: retrieves submitted orders from database
app.get('/orders/M01023728', async (req, res) => {

    //Looks through database orders collection
    //define database and its collection
    try {

        const db = client.db('lessonsDB');
        const orders = await db.collection('orders').find({})
                       .toArray();

        //retrieves all orders of successful               
        res.json(orders);

        //Error response
    } catch (error) {

        res.status(500).json({
            error: 'Unable to retrieve orders'
        });
    }
});

//POST: orders that were made and posted inside database
app.post ('/orders/M01023728', async (req, res) => {

    try {

        //orders and database definition
        const order = req.body;
        const db = client.db('lessonsDB')

        //orders database
        await db.collection('orders').insertOne(order);

        //if successful responds with orders
        res.json(order);

      //Error response
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to save order'
        });
    }
});

//PUT: updating lesson attributes e.g spaces
app.put('/lessons/M01023728/:id', async (req, res) => {

    try {

        //defines lesson id for updating and Database
        const lessonId = parseInt(req.params.id);
        const db = client.db('lessonsDB')

        //Updates lesson attributes inside the database
        const updateData = req.body;

        const result = await db.collection('lessons')
        .updateOne( { id: lessonId }, {$set: updateData} );

        console.log(result);
        
        //Success response gives result
        res.json(result)
    
        //Error
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to update data'
        });
    }
});
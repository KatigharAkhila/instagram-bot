/**
 * INSTAGRAM COMMENT AUTO-RESPONDER (Free Version)
 * Responds to every new comment on your posts.
 */

const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const app = express();

app.use(bodyParser.json());

// --- CONFIGURATION ---
// 1. Get your Access Token from Meta Developer Portal
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN; 
// 2. Create a random password for webhook verification
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'my_secret_password'; 

// --- WEBHOOK VERIFICATION (Meta "Handshake") ---
app.get('/webhook', (req, res) => {
  let mode = req.query['hub.mode'];
  let token = req.query['hub.verify_token'];
  let challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('WEBHOOK_VERIFIED');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

// --- MAIN LOGIC: LISTEN FOR COMMENTS ---
app.post('/webhook', (req, res) => {
  let body = req.body;

  if (body.object === 'instagram') {
    // Loop through every entry
    body.entry.forEach(function(entry) {
      
      // 'changes' array contains comments/mentions (NOT 'messaging')
      if (entry.changes) {
        entry.changes.forEach(function(change) {
          
          // Check if the change is a "comment"
          if (change.field === 'comments') {
            const value = change.value;
            
            // value.id = The Comment ID (We need this to reply)
            // value.text = What the user typed
            // value.from.id = The User's ID
            
            // PREVENT INFINITE LOOPS: 
            // Don't reply to your own account's comments
            // You should replace 'YOUR_INSTAGRAM_ID' with your real ID in .env
            if (value.from.id !== process.env.MY_INSTAGRAM_ID) {
                console.log(`New Comment: ${value.text}`);
                handleComment(value.id, value.text, value.from.id);
            }
          }
        });
      }
    });
    res.status(200).send('EVENT_RECEIVED');
  } else {
    res.sendStatus(404);
  }
});

// --- REPLY ENGINE ---
async function handleComment(commentId, commentText, userId) {
    let replyText = "";

    // KEYWORD LOGIC
    const text = commentText.toLowerCase();

    if (text.includes("price")) {
        replyText = "Hey! Check your DMs, I just sent you the pricing details! 💸";
        // OPTIONAL: Call sendPrivateDM() here if you want to DM them instead
    } else if (text.includes("link")) {
        replyText = "Here is the link you asked for: www.example.com 🔗";
    } else {
        replyText = "Thanks for your comment! ❤️ We will get back to you soon.";
    }

    // 1. PUBLIC REPLY (Reply directly in the comment section)
    await sendPublicReply(commentId, replyText);
}

// Function to Reply Publicly to the Comment
async function sendPublicReply(commentId, message) {
    try {
        await axios.post(
            `https://graph.facebook.com/v18.0/${commentId}/replies`,
            null, 
            {
                params: {
                    access_token: PAGE_ACCESS_TOKEN,
                    message: message
                }
            }
        );
        console.log("✅ Replied to comment:", commentId);
    } catch (error) {
        console.error("❌ Failed to reply:", error.response ? error.response.data : error.message);
    }
}

// Listen on port
const listener = app.listen(process.env.PORT, () => {
  console.log('Your app is listening on port ' + listener.address().port);
});
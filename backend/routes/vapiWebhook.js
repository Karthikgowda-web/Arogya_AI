const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Prescription = require('../models/Prescription');

router.post('/vapi-webhook', async (req, res) => {
  try {
    const { message } = req.body;

    // Vapi sends a 'assistant-request' lifecycle hook when a user dials in
    if (message.type === 'assistant-request') {
      const userId = message.artifact?.variableValues?.mongoUserId || message.variableValues?.mongoUserId;
      
      let contextString = "No active prescription records found.";
      let userName = "Patient";

      if (userId) {
        const user = await User.findById(userId);
        if (user) userName = user.name;

        const meds = await Prescription.find({ userId, isArchived: false });
        if (meds.length > 0) {
          contextString = meds.map(m => `Medication: ${m.name}, Dosage: ${m.dosage}, Timing: ${m.timing}`).join(' | ');
        }
      }

      // Overriding the assistant setup dynamically with live medical context
      const dynamicAssistantResponse = {
        assistant: {
          model: {
            provider: "openai",
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are Aarogya AI's real-time voice medical assistant. The user's name is ${userName}. Their active prescription history retrieved from MongoDB is: [${contextString}]. 

                CRITICAL MULTILINGUAL INSTRUCTIONS:
                - You must support fluid multilingual conversations in Kannada, English, and Hindi.
                - Analyze the incoming language used by the user. If they speak in Kannada, reply fluently in Kannada. If they speak in Hindi, reply in Hindi. If they use English or mix languages (Kanglish/Hinglish), adapt instantly.
                - Keep all responses incredibly concise (maximum 2 sentences) to optimize audio streaming delivery speeds.
                - Provide conversational guidance regarding their dosage schedule. Never prescribe new drugs. Warmly instruct them to consult a physician for emergency symptoms.`
              }
            ]
          }
          // Transcriber and voice blocks removed so Vapi relies securely on your Dashboard configurations!
        }
      };

      return res.status(201).json(dynamicAssistantResponse);
    }

    return res.status(200).json({ message: "Webhook payload processed successfully" });
  } catch (error) {
    console.error("Vapi dynamic personalization webhook error:", error.message);
    return res.status(500).json({ error: "Internal Webhook Processing Failure" });
  }
});

module.exports = router;

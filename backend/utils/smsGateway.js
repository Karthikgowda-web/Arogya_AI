const sendMissedMedicationAlert = async (phoneNumber, patientName, medicineName, scheduledTime) => {
  const message = `⚠️ Aarogya AI Alert: ${patientName} has missed their scheduled dose of ${medicineName} at ${scheduledTime}. Please ensure they take it immediately.`;
  
  // Console logging mimics the behavior of Twilio or an Indian text provider API success dispatch
  console.log('----------------------------------------------------');
  console.log(`[SMS GATEWAY DISPATCH] -> To: ${phoneNumber}`);
  console.log(`[PAYLOAD]: ${message}`);
  console.log('----------------------------------------------------');
  
  // Production Note: Wire actual Twilio Client here using process.env.TWILIO_SID
  return true;
};

module.exports = { sendMissedMedicationAlert };

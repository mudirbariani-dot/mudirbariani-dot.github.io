// 1. Anzisha Pi SDK
window.Pi.init({ version: "2.0", sandbox: true });

// 2. Kazi ya kumtambulisha mtumiaji (Authentication)
async function authenticateUser() {
  try {
    const scopes = ['username', 'payments'];
    const auth = await window.Pi.authenticate(scopes, onIncompletePaymentFound);
    console.log("Mtumiaji ametambuliwa:", auth.user.username);
    return auth;
  } catch (error) {
    console.error("Hitilafu kwenye utambulisho:", error);
  }
}

// 3. Kushughulikia malipo ambayo hayajakamilika
function onIncompletePaymentFound(payment) {
  console.log("Malipo ambayo hayajakamilika yamepatikana:", payment);
  // Hapa unaweza kutuma taarifa kwenda kwenye server yako (Vercel) kukamilisha
}

// 4. Kazi ya kuanzisha malipo (Payment)
async function makePayment(amount, memo, metadata) {
  try {
    const payment = await window.Pi.createPayment({
      amount: amount, // mfano: 10.0
      memo: memo,     // mfano: "Malipo ya huduma"
      metadata: metadata // mfano: { orderId: "12345" }
    }, {
      onReadyForServerApproval: function(paymentId) {
        console.log("Inasubiri idhini ya server:", paymentId);
        // Tuma paymentId kwenda kwenye API yako ya Vercel (/api/approve)
      },
      onReadyForServerCompletion: function(paymentId, txid) {
        console.log("Malipo yamekamilika:", paymentId, txid);
        // Tuma paymentId na txid kwenda kwenye API yako ya Vercel (/api/complete)
      },
      onCancel: function(paymentId) {
        console.log("Malipo yameghairiwa:", paymentId);
      },
      onError: function(error, payment) {
        console.error("Hitilafu kwenye malipo:", error);
      }
    });
  } catch (error) {
    console.error("Imeshindwa kuanzisha malipo:", error);
  }
}

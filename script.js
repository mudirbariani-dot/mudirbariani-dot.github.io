// 1. Anzisha Pi SDK
if (window.Pi) {
    window.Pi.init({ version: "2.0", sandbox: true });
}

// 2. Kazi ya kumtambulisha mtumiaji (Authentication)
async function authenticateUser() {
    const badge = document.getElementById("pi-user-badge");

    if (!window.Pi) {
        if (badge) badge.textContent = "Fungua ndani ya Pi Browser";
        return null;
    }

    try {
        const scopes = ["username", "payments"];
        const onIncompletePaymentFound = (payment) => {
            console.log("Muamala ambao haujakamilika umepatikana:", payment);
        };

        const authResult = await window.Pi.authenticate(scopes, onIncompletePaymentFound);
        const username = authResult?.user?.username || "Pioneer";

        if (badge) {
            badge.textContent = "Karibu, @" + username;
        }

        return authResult;
    } catch (err) {
        console.error("Hitilafu wakati wa kuingia Pi:", err);
        if (badge) {
            badge.textContent = "Imeshindwa kuunganisha na Pi";
        }
        return null;
    }
}

// 3. Kazi ya kufanya malipo ya Pi
async function payWithPi(amount, service) {
    if (!window.Pi) {
        alert("Tafadhali fungua app hii ndani ya Pi Browser ili kulipa kwa Pi.");
        return;
    }

    const paymentData = {
        amount: amount,
        memo: "Malipo ya huduma: " + service,
        metadata: { service: service, app: "Mental Health in the Community" }
    };

    const paymentCallbacks = {
        onReadyForServerApproval: function (paymentId) {
            console.log("Tayari kwa idhini ya server (paymentId):", paymentId);
        },
        onReadyForServerCompletion: function (paymentId, txid) {
            console.log("Malipo yamekamilika (paymentId):", paymentId, "txid:", txid);
            alert("Asante! Malipo yako ya " + amount + " π kwa huduma ya " + service + " yamepokelewa.");
        },
        onCancel: function (paymentId) {
            console.log("Malipo yamesitishwa:", paymentId);
            alert("Malipo yamesitishwa.");
        },
        onError: function (error, payment) {
            console.error("Hitilafu ya malipo:", error, payment);
            alert("Kumetokea hitilafu wakati wa kuchakata malipo.");
        }
    };

    try {
        await window.Pi.createPayment(paymentData, paymentCallbacks);
    } catch (err) {
        console.error("Imeshindwa kuanzisha malipo:", err);
    }
}

// Anza utambuzi wa mtumiaji ukurasa ukifunguka
window.addEventListener("DOMContentLoaded", () => {
    authenticateUser();
});

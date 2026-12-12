require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PI_API_KEY = process.env.PI_API_KEY;
const PI_API_BASE_URL = process.env.PI_API_BASE_URL || 'https://api.minepi.com';

// Huduma na bei zake zinazofanana na HTML yako
const SERVICES = {
    health: { amount: 0.005, title: 'Washauri wa Kiafya' },
    driving: { amount: 0.005, title: 'Washauri wa Udereva' },
    marriage: { amount: 0.005, title: 'Ushauri wa Watu wa Ndoa' },
    emergency: { amount: 0.003, title: 'Kikao cha Haraka (Priority)' },
    vip: { amount: 0.001, title: 'AI Chatbot VIP (Saa 24)' }
};

app.use(express.json());

// Kuhudumia mafaili ya frontend (index.html, script.js, validation-key.txt, n.k.)
app.use(express.static(path.join(__dirname)));

// Ukurasa mkuu
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Kuangalia hali ya server na mipangilio ya mazingira
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        piApiConfigured: Boolean(PI_API_KEY),
        services: SERVICES
    });
});

// Hatua ya 1 ya malipo ya Pi: Approve payment kwenye server
app.post('/api/payments/approve', async (req, res) => {
    try {
        const { paymentId, serviceKey } = req.body;

        if (!paymentId) {
            return res.status(400).json({ error: 'paymentId inahitajika.' });
        }

        if (!PI_API_KEY) {
            return res.status(500).json({ error: 'PI_API_KEY haijawekwa kwenye .env' });
        }

        // Hakiki malipo kwanza kutoka Pi API ili kuhakiki kiasi na hali yake
        const paymentRes = await fetch(`${PI_API_BASE_URL}/v2/payments/${paymentId}`, {
            headers: {
                'Authorization': `Key ${PI_API_KEY}`
            }
        });

        if (!paymentRes.ok) {
            const errText = await paymentRes.text();
            return res.status(paymentRes.status).json({
                error: 'Imeshindwa kusoma taarifa za malipo kutoka Pi.',
                details: errText
            });
        }

        const paymentData = await paymentRes.json();

        // Ukipitisha serviceKey, hakiki kiasi kinalingana na huduma husika
        if (serviceKey && SERVICES[serviceKey]) {
            const expectedAmount = SERVICES[serviceKey].amount;
            if (Number(paymentData.amount) !== Number(expectedAmount)) {
                return res.status(400).json({
                    error: 'Kiasi cha malipo hakilingani na huduma iliyochaguliwa.',
                    expectedAmount,
                    receivedAmount: paymentData.amount
                });
            }
        }

        // Idhinisha (approve) malipo kwenye Pi Platform API
        const approveRes = await fetch(`${PI_API_BASE_URL}/v2/payments/${paymentId}/approve`, {
            method: 'POST',
            headers: {
                'Authorization': `Key ${PI_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        const approveData = await approveRes.json();

        if (!approveRes.ok) {
            return res.status(approveRes.status).json({
                error: 'Imeshindwa kuidhinisha malipo.',
                details: approveData
            });
        }

        return res.json({
            approved: true,
            payment: approveData
        });
    } catch (err) {
        console.error('Approve error:', err);
        return res.status(500).json({ error: 'Hitilafu ya ndani ya server wakati wa kuidhinisha malipo.' });
    }
});

// Hatua ya 2 ya malipo ya Pi: Complete payment baada ya kupata txid kutoka blockchain
app.post('/api/payments/complete', async (req, res) => {
    try {
        const { paymentId, txid } = req.body;

        if (!paymentId || !txid) {
            return res.status(400).json({ error: 'paymentId na txid vinahitajika.' });
        }

        if (!PI_API_KEY) {
            return res.status(500).json({ error: 'PI_API_KEY haijawekwa kwenye .env' });
        }

        const completeRes = await fetch(`${PI_API_BASE_URL}/v2/payments/${paymentId}/complete`, {
            method: 'POST',
            headers: {
                'Authorization': `Key ${PI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ txid })
        });

        const completeData = await completeRes.json();

        if (!completeRes.ok) {
            return res.status(completeRes.status).json({
                error: 'Imeshindwa kukamilisha malipo.',
                details: completeData
            });
        }

        // Hapa unaweza kuhifadhi rekodi ya malipo kwenye database na kufungua huduma (mf. VIP saa 24 au kikao)
        return res.json({
            completed: true,
            payment: completeData
        });
    } catch (err) {
        console.error('Complete error:', err);
        return res.status(500).json({ error: 'Hitilafu ya ndani ya server wakati wa kukamilisha malipo.' });
    }
});

app.listen(PORT, () => {
    console.log(`Server inaendesha kwenye port ${PORT}`);
});

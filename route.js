const express = require('express');
const router = express.Router();

const PI_API_KEY = process.env.PI_API_KEY;
const PI_API_BASE_URL = process.env.PI_API_BASE_URL || 'https://api.minepi.com';

// Huduma na bei zake zinazolingana na index.html
const SERVICES = {
    health: { amount: 0.005, title: 'Washauri wa Kiafya' },
    driving: { amount: 0.005, title: 'Washauri wa Udereva' },
    marriage: { amount: 0.005, title: 'Ushauri wa Watu wa Ndoa' },
    emergency: { amount: 0.003, title: 'Kikao cha Haraka (Priority)' },
    vip: { amount: 0.001, title: 'AI Chatbot VIP (Saa 24)' }
};

// Kuangalia hali ya API na mipangilio
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        piApiConfigured: Boolean(PI_API_KEY),
        services: SERVICES
    });
});

// Hatua ya 1: Approve payment kwenye Pi Platform API
router.post('/payments/approve', async (req, res) => {
    try {
        const { paymentId, serviceKey } = req.body;

        if (!paymentId) {
            return res.status(400).json({ error: 'paymentId inahitajika.' });
        }

        if (!PI_API_KEY) {
            return res.status(500).json({ error: 'PI_API_KEY haijawekwa kwenye .env' });
        }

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

// Hatua ya 2: Complete payment baada ya kupata txid
router.post('/payments/complete', async (req, res) => {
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

        return res.json({
            completed: true,
            payment: completeData
        });
    } catch (err) {
        console.error('Complete error:', err);
        return res.status(500).json({ error: 'Hitilafu ya ndani ya server wakati wa kukamilisha malipo.' });
    }
});

module.exports = router;

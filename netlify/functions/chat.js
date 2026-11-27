const fetch = require('node-fetch');

exports.handler = async function(event, context) {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const { message, subject } = JSON.parse(event.body);
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return {
                statusCode: 500,
                body: JSON.stringify({ reply: 'خطأ: مفتاح Gemini API غير مضاف في إعدادات المنصة.' })
            };
        }

        let systemPrompt = "أنت مساعد تعليمي خبير في المنهج المدرسي.";
        if (subject === 'biology' || message.includes('أحياء')) {
            systemPrompt = "أنت 'AI لجين'، أستاذ وخبير مادة الأحياء للثانوية العامة (جيل 2009). قدم إجابات علمية دقيقة ومبسطة وخالية تماماً من أي أخطاء.";
        } else if (subject === 'chemistry' || message.includes('كيمياء')) {
            systemPrompt = "أنت 'Atom AI'، أستاذ وخبير مادة الكيمياء للثانوية العامة (جيل 2009). قدم إجابات دقيقة ومعادلات صحيحة تفصيلية.";
        }

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    { role: 'user', parts: [{ text: systemPrompt + "\n\nسؤال الطالب: " + message }] }
                ]
            })
        });

        const data = await response.json();

        if (data.candidates && data.candidates[0].content) {
            const reply = data.candidates[0].content.parts[0].text;
            return { statusCode: 200, body: JSON.stringify({ reply }) };
        } else {
            console.error('Gemini API Error:', data);
            return { statusCode: 500, body: JSON.stringify({ reply: 'عذراً، حدث خطأ في معالجة الرد من خادم Gemini.' }) };
        }

    } catch (error) {
        console.error('Server Error:', error);
        return { statusCode: 500, body: JSON.stringify({ reply: 'عذراً، تعذر الاتصال بالخادم حالياً.' }) };
    }
};
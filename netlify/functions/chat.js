const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

exports.handler = async function(event, context) {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: JSON.stringify({ reply: 'Method Not Allowed' }) };
    }

    try {
        const bodyData = JSON.parse(event.body || '{}');
        const message = bodyData.message || '';
        const course = bodyData.course || 'biology';
        const image = bodyData.image || null;

        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            return { statusCode: 500, body: JSON.stringify({ reply: 'خطأ: مفتاح الـ API غير مُعد في إعدادات Netlify.' }) };
        }

        // قراءة الكتاب النصي الخاص بالمادة
        let bookContent = "";
        try {
            const fileName = course === 'biology' ? 'biology-book.txt' : 'chemistry-book.txt';
            const filePath = path.join(__dirname, fileName);
            if (fs.existsSync(filePath)) {
                bookContent = fs.readFileSync(filePath, 'utf8').substring(0, 10000);
            }
        } catch (e) {
            bookContent = "اعتمد على منهاج توجيهي الأردن.";
        }

        const systemPrompt = course === 'biology'
            ? `أنت لجين AI، المساعد الذكي والودود لمنهاج الأحياء الأردني. اعتمد بشكل أساسي على محتوى الكتاب:\n${bookContent}\nأجب بوضوح ودقة.`
            : `أنت أتوم AI، المساعد الذكي لمنهاج الكيمياء الأردني. اعتمد بشكل أساسي على محتوى الكتاب:\n${bookContent}\nأجب بوضوح ودقة.`;

        let userContent = [{ type: "text", text: message || "ما هذا السؤال في الصورة؟" }];
        if (image) {
            userContent.push({ type: "image_url", image_url: { url: image } });
        }

        const modelName = image ? 'meta-llama/llama-3.2-11b-vision-preview' : 'llama-3.3-70b-versatile';

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: modelName,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userContent }
                ],
                temperature: 0.3,
                max_tokens: 1024
            })
        });

        const data = await response.json();
        
        if (data.error) {
            return { statusCode: 400, body: JSON.stringify({ reply: 'خطأ من مزود الذكاء الاصطناعي: ' + data.error.message }) };
        }

        const reply = data.choices && data.choices[0] ? data.choices[0].message.content : 'لم أتمكن من الحصول على إجابة.';

        return {
            statusCode: 200,
            body: JSON.stringify({ reply })
        };
    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ reply: 'خطأ في الخادم الداخلي: ' + error.message })
        };
    }
};
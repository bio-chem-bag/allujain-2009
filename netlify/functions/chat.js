const fetch = require('node-fetch');

exports.handler = async function(event, context) {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const { message, subject } = JSON.parse(event.body);
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            return {
                statusCode: 500,
                body: JSON.stringify({ reply: 'خطأ: مفتاح الذكاء الاصطناعي (GROQ_API_KEY) غير مضاف في إعدادات المنصة.' })
            };
        }

        // تحديد شخصية الأستاذ الخبير حسب المادة
        let systemPrompt = "أنت مساعد تعليمي ذكي وخبير متخصص في تدريس المنهج المدرسي. أجب بدقة علمية متناهية.";
        if (subject === 'biology' || message.includes('أحياء')) {
            systemPrompt = "أنت 'AI لجين'، أستاذ وخبير مادة الأحياء للثانوية العامة (جيل 2009). تمتلك معرفة عميقة وشاملة بكل تفاصيل علم الأحياء، الخلية، الوراثة، التناسل، والوظائف الحيوية. قدم إجابات علمية دقيقة، واضحة، وخالية تماماً من أي أخطاء، واشرح المفاهيم بطريقة تربوية مبسطة ومحفزة للطالب.";
        } else if (subject === 'chemistry' || message.includes('كيمياء')) {
            systemPrompt = "أنت 'Atom AI'، أستاذ وخبير مادة الكيمياء للثانوية العامة (جيل 2009). تمتلك معرفة واسعة بالمعادلات، الحسابات الكيميائية، التفاعلات، الحموض والقواعد، وسرعة التفاعلات. قدم إجابات دقيقة للغاية، واشرح الخطوات الرياضية والكيميائية بالتفصيل وبشكل صحيح تماماً.";
        }

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: message }
                ],
                temperature: 0.3, // لتقليل التخبط وزيادة الدقة العلمية
                max_tokens: 1500
            })
        });

        const data = await response.json();

        if (data.choices && data.choices.length > 0) {
            return {
                statusCode: 200,
                body: JSON.stringify({ reply: data.choices[0].message.content })
            };
        } else {
            console.error('Groq Error:', data);
            return {
                statusCode: 500,
                body: JSON.stringify({ reply: 'عذراً، حدث خطأ في معالجة الرد من خادم الذكاء الاصطناعي.' })
            };
        }

    } catch (error) {
        console.error('Server Error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ reply: 'عذراً، تعذر الاتصال بالخادم حالياً.' })
        };
    }
};

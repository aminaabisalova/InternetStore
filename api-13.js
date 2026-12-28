// Локальный API. Не изменять!!!
(() => {
    const data = [
        {
            "id": 1,
            "title": "Мышь",
            "category": "Техника",
            "price": 950,
            "stock": 5
        },
        {
            "id": 2,
            "title": "Клавиатура",
            "category": "Техника",
            "price": 2100,
            "stock": 3
        },
        {
            "id": 3,
            "title": "Коврик",
            "category": "Аксессуары",
            "price": 490,
            "stock": 0
        },
        {
            "id": 4,
            "title": "Кабель",
            "category": "Аксессуары",
            "price": 350,
            "stock": 8
        },
        {
            "id": 5,
            "title": "Наушники",
            "category": "Техника",
            "price": 1500,
            "stock": 2
        },
        {
            "id": 6,
            "title": "Чехол",
            "category": "Аксессуары",
            "price": 600,
            "stock": 4
        }
    ];
    const row = id => data.find(item => item.id === id);
    const nat = x => Number.isInteger(x) && x >= 0;
    const pos = x => nat(x) && x > 0;
    const money = x => Number.isFinite(x) && x >= 0;
    const positive = x => money(x) && x > 0;
    const bool = x => typeof x === 'boolean';
    const text = x => typeof x === 'string' && x.trim().length > 0;
    const ids = x => Array.isArray(x) && x.length > 0 && x.every(row) && new Set(x).size === x.length;
    const lines = x => Array.isArray(x) && x.every(i => pos(i?.quantity)) && ids(x.map(i => i.id));
    const valid = x => lines(x.items) &&
        x.items.every(i => row(i.id).stock >= i.quantity) &&
        bool(x.delivery) &&
        positive(x.totalPrice);

    function reply(status, body) {
        return new Response(JSON.stringify(body), {
            status, headers: { 'Content-Type': 'application/json' }
        });
    }

    window.apiFetch = async function (url, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        const fail = method === 'POST' && window.apiFetch.failNextPost === true;
        if (fail) window.apiFetch.failNextPost = false;
        await new Promise(resolve => setTimeout(resolve, 600));
        if (fail) return reply(500, {error: 'Учебный сбой'});
        if (method === 'GET' && url === '/products') return reply(200, data);
        if (method !== 'POST' || url !== '/orders') {
            return reply(404, {error: 'Проверьте метод и адрес'});
        }
        let x;
        try { x = JSON.parse(options.body); }
        catch { return reply(400, {error: 'Ожидается JSON'}); }
        if (!text(x?.createdAt) || !Number.isFinite(Date.parse(x.createdAt))) {
            return reply(400, {error: 'Укажите дату createdAt в формате ISO 8601'});
        }
        if (!valid(x)) return reply(400, {error: 'Проверьте поля и типы данных запроса: items, delivery, totalPrice, createdAt'});
        return reply(201, x);
    };
})();

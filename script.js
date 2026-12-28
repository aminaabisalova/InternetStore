const message = document.querySelector("#message");
const summary = document.querySelector("#summary");
const products = document.querySelector("#products");

let initialDataset = [];

async function showProducts() {
    summary.innerHTML = "";
    products.innerHTML = "";

    const response = await window.apiFetch("/products", { method: "GET" });

    if (!response.ok) {
        const data = await response.json();
        message.textContent = "Ошибка: " + data.error;
        return;
    }

    initialDataset = await response.json();

    showSummary(initialDataset);
    showProductsList(initialDataset);
    message.textContent = "";
}

function showSummary(items) {
    let total = 0;

    items.forEach((item) => {
        total = total + item.price * item.stock;
    });

    const names = [];

    items.forEach((item) => {
        if (item.stock > 0 && !names.includes(item.title)) {
            names.push(item.title);
        }
    });

    const p1 = document.createElement("p");
    p1.textContent = "Общая стоимость товаров на складе: " + total + " руб.";

    const p2 = document.createElement("p");
    p2.textContent = "Количество различных наименований, доступных для покупки: " + names.length;

    summary.append(p1, p2);
}

function showProductsList(items) {
    items.forEach((item) => {
        const card = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.title;

        const category = document.createElement("p");
        category.textContent = "Категория: " + item.category;

        const price = document.createElement("p");
        price.textContent = "Стоимость: " + item.price + " руб.";

        const stock = document.createElement("p");
        if (item.stock > 0) {
            stock.textContent = "В наличии: " + item.stock + " шт.";
        } else {
            stock.textContent = "Нет в наличии";
        }

        card.append(title, category, price, stock);
        products.append(card);
    });
}

showProducts();
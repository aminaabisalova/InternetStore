const message = document.querySelector("#message");
const summary = document.querySelector("#summary");
const products = document.querySelector("#products");

const search = document.querySelector("#search");
const category = document.querySelector("#category");
const sort = document.querySelector("#sort");

const cart = document.querySelector("#cart");
const cartSummary = document.querySelector("#cartSummary");
const clearCartButton = document.querySelector("#clearCart");
const checkoutButton = document.querySelector("#checkout");
const totals = document.querySelector("#totals");
const deliveryInputs = document.querySelectorAll('input[name="delivery"]');
const ordersBlock = document.querySelector("#orders");

let initialDataset = [];
let cartItems = [];
let delivery = false;
let isOrdering = false;
let orders = [];

const STORAGE_KEY = "application_records_v2";

function saveState() {
    const stockMap = {};

    initialDataset.forEach((item) => {
        stockMap[item.id] = item.stock;
    });

    const state = {
        orders: orders,
        cartItems: cartItems,
        stock: stockMap
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
        return null;
    }

    return JSON.parse(raw);
}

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

    const saved = loadState();

    if (saved) {
        if (saved.orders) {
            orders = saved.orders;
        }

        if (saved.cartItems) {
            cartItems = saved.cartItems;
        }

        if (saved.stock) {
            initialDataset.forEach((item) => {
                if (saved.stock[item.id] !== undefined) {
                    item.stock = saved.stock[item.id];
                }
            });
        }
    }

    showSummary(initialDataset);
    renderCategories(initialDataset);
    renderProducts();
    renderCart();
    renderOrders();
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

function renderCategories(items) {
    const categories = [];

    items.forEach((item) => {
        if (!categories.includes(item.category)) {
            categories.push(item.category);
        }
    });

    categories.forEach((name) => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        category.append(option);
    });
}

function stockStatus(stock) {
    if (stock === 0) return "Нет в наличии";
    if (stock <= 2) return "Заканчивается";
    return "В наличии";
}

function stockColor(stock) {
    if (stock === 0) return "red";
    if (stock <= 2) return "orange";
    return "green";
}

function renderProducts() {
    products.innerHTML = "";

    let list = [];

    initialDataset.forEach((item) => {
        list.push(item);
    });

    const name = search.value.toLowerCase();

    if (name !== "") {
        list = list.filter((item) => item.title.toLowerCase().includes(name));
    }

    if (category.value !== "") {
        list = list.filter((item) => item.category === category.value);
    }

    if (sort.value === "asc") {
        list.sort(function (a, b) { return a.price - b.price; });
    }

    if (sort.value === "desc") {
        list.sort(function (a, b) { return b.price - a.price; });
    }

    if (list.length === 0) {
        const p = document.createElement("p");
        p.textContent = "Товары не найдены";
        products.append(p);
        return;
    }

    list.forEach((item) => {
        const card = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.title;

        const cat = document.createElement("p");
        cat.textContent = "Категория: " + item.category;

        const price = document.createElement("p");
        price.textContent = "Стоимость: " + item.price + " руб.";

        const stock = document.createElement("p");
        stock.textContent = "Количество: " + item.stock + " шт. — " + stockStatus(item.stock);
        stock.style.color = stockColor(item.stock);

        const addButton = document.createElement("button");
        addButton.textContent = "Добавить в корзину";
        addButton.disabled = item.stock === 0 || isOrdering;
        addButton.addEventListener("click", function () {
            addToCart(item);
        });

        card.append(title, cat, price, stock, addButton);
        products.append(card);
    });
}

function findProduct(id) {
    return initialDataset.find(function (item) {
        return item.id === id;
    });
}

function findCartItem(id) {
    return cartItems.find(function (item) {
        return item.id === id;
    });
}

function addToCart(product) {
    if (isOrdering) {
        return;
    }

    if (product.stock === 0) {
        message.textContent = "Товара нет в наличии";
        return;
    }

    const item = findCartItem(product.id);

    if (item) {
        if (item.quantity >= product.stock) {
            message.textContent = "Нельзя превысить остаток на складе";
            return;
        }
        item.quantity = item.quantity + 1;
    } else {
        cartItems.push({
            id: product.id,
            title: product.title,
            price: product.price,
            quantity: 1
        });
    }

    message.textContent = "";
    saveState();
    renderCart();
}

function changeQuantity(id, delta) {
    if (isOrdering) {
        return;
    }

    const item = findCartItem(id);
    const product = findProduct(id);

    if (!item || !product) {
        return;
    }

    const next = item.quantity + delta;

    if (next <= 0) {
        removeFromCart(id);
        return;
    }

    if (next > product.stock) {
        message.textContent = "Нельзя превысить остаток на складе";
        return;
    }

    item.quantity = next;
    message.textContent = "";
    saveState();
    renderCart();
}

function removeFromCart(id) {
    if (isOrdering) {
        return;
    }

    cartItems = cartItems.filter(function (item) {
        return item.id !== id;
    });
    saveState();
    renderCart();
}

function clearCart() {
    if (isOrdering) {
        return;
    }

    cartItems = [];
    saveState();
    renderCart();
}

function getDiscount(goodsSum) {
    if (goodsSum < 2000) return 0;
    if (goodsSum < 5000) return 5;
    if (goodsSum < 10000) return 10;
    return 15;
}

function getDelivery(sumWithDiscount, isDelivery) {
    if (!isDelivery) return 0;
    if (sumWithDiscount >= 5000) return 0;
    return 350;
}

function renderCart() {
    cart.innerHTML = "";

    if (cartItems.length === 0) {
        const p = document.createElement("p");
        p.textContent = "Корзина пуста";
        cart.append(p);
        cartSummary.textContent = "Товаров в корзине: 0 наименований, 0 шт.";
        totals.innerHTML = "";
        return;
    }

    let units = 0;
    let goodsSum = 0;

    cartItems.forEach((item) => {
        units = units + item.quantity;
        goodsSum = goodsSum + item.price * item.quantity;

        const row = document.createElement("div");

        const title = document.createElement("p");
        title.textContent = item.title + " — " + item.price.toFixed(2) + " руб. × " + item.quantity + " = " + (item.price * item.quantity).toFixed(2) + " руб.";

        const quantity = document.createElement("p");
        quantity.textContent = "Количество: " + item.quantity + " шт.";

        const minusButton = document.createElement("button");
        minusButton.textContent = "-";
        minusButton.disabled = isOrdering;
        minusButton.addEventListener("click", function () {
            changeQuantity(item.id, -1);
        });

        const plusButton = document.createElement("button");
        plusButton.textContent = "+";
        plusButton.disabled = isOrdering;
        plusButton.addEventListener("click", function () {
            changeQuantity(item.id, 1);
        });

        const removeButton = document.createElement("button");
        removeButton.textContent = "Удалить";
        removeButton.disabled = isOrdering;
        removeButton.addEventListener("click", function () {
            removeFromCart(item.id);
        });

        row.append(title, quantity, minusButton, plusButton, removeButton);
        cart.append(row);
    });

    cartSummary.textContent = "Товаров в корзине: " + cartItems.length + " наименований, " + units + " шт.";

    const percent = getDiscount(goodsSum);
    const discountSum = goodsSum * percent / 100;
    const sumWithDiscount = goodsSum - discountSum;
    const deliverySum = getDelivery(sumWithDiscount, delivery);
    const totalSum = sumWithDiscount + deliverySum;

    totals.innerHTML = "";

    const p1 = document.createElement("p");
    p1.textContent = "Общая стоимость товаров: " + goodsSum.toFixed(2) + " руб.";

    const p2 = document.createElement("p");
    p2.textContent = "Размер скидки: " + discountSum.toFixed(2) + " руб. (" + percent + "%)";

    const p3 = document.createElement("p");
    p3.textContent = "Стоимость доставки: " + deliverySum.toFixed(2) + " руб.";

    const p4 = document.createElement("p");
    p4.textContent = "Итоговая сумма заказа: " + totalSum.toFixed(2) + " руб.";

    totals.append(p1, p2, p3, p4);
}

function renderOrders() {
    ordersBlock.innerHTML = "";

    if (orders.length === 0) {
        const p = document.createElement("p");
        p.textContent = "Заказов пока нет";
        ordersBlock.append(p);
        return;
    }

    for (let i = orders.length - 1; i >= 0; i--) {
        const order = orders[i];
        const block = document.createElement("div");

        const date = new Date(order.createdAt);
        const dateText = date.toLocaleString("ru-RU");

        const p1 = document.createElement("p");
        p1.textContent = "Дата: " + dateText;

        const p2 = document.createElement("p");
        p2.textContent = "Способ получения: " + (order.delivery ? "Доставка" : "Самовывоз");

        const p3 = document.createElement("p");
        p3.textContent = "Итоговая сумма: " + order.totalPrice.toFixed(2) + " руб.";

        const p4 = document.createElement("p");
        p4.textContent = "Размер скидки: " + order.discount.toFixed(2) + " руб.";

        const itemsText = document.createElement("p");
        let text = "Товары: ";

        order.items.forEach((item, index) => {
            if (index > 0) {
                text = text + ", ";
            }
            text = text + item.title + " — " + item.quantity + " шт. × " + item.price.toFixed(2) + " руб.";
        });

        itemsText.textContent = text;

        const repeatButton = document.createElement("button");
        repeatButton.textContent = "Добавить товары в корзину";
        repeatButton.addEventListener("click", function () {
            addOrderToCart(order);
        });

        block.append(p1, p2, p3, p4, itemsText, repeatButton);
        ordersBlock.append(block);
    }
}

function addOrderToCart(order) {
    if (isOrdering) {
        return;
    }

    order.items.forEach((item) => {
        const product = findProduct(item.id);

        if (!product) {
            return;
        }

        if (product.stock === 0) {
            return;
        }

        const existing = findCartItem(item.id);
        const current = existing ? existing.quantity : 0;
        const maxAdd = product.stock - current;

        if (maxAdd <= 0) {
            return;
        }

        let toAdd = item.quantity;

        if (toAdd > maxAdd) {
            toAdd = maxAdd;
        }

        if (existing) {
            existing.quantity = existing.quantity + toAdd;
        } else {
            cartItems.push({
                id: product.id,
                title: product.title,
                price: product.price,
                quantity: toAdd
            });
        }
    });

    saveState();
    renderCart();
}

async function checkoutOrder() {
    if (isOrdering) {
        return;
    }

    if (cartItems.length === 0) {
        message.textContent = "Нельзя оформить пустой заказ";
        return;
    }

    let goodsSum = 0;

    cartItems.forEach((item) => {
        goodsSum = goodsSum + item.price * item.quantity;
    });

    const percent = getDiscount(goodsSum);
    const discountSum = goodsSum * percent / 100;
    const sumWithDiscount = goodsSum - discountSum;
    const deliverySum = getDelivery(sumWithDiscount, delivery);
    const totalSum = sumWithDiscount + deliverySum;

    const items = [];

    cartItems.forEach((item) => {
        items.push({
            id: item.id,
            quantity: item.quantity,
            title: item.title,
            price: item.price
        });
    });

    const body = {
        items: items,
        delivery: delivery,
        totalPrice: totalSum,
        createdAt: new Date().toISOString()
    };

    isOrdering = true;
    message.textContent = "Оформление заказа...";
    renderProducts();
    renderCart();

    const response = await window.apiFetch("/orders", {
        method: "POST",
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const data = await response.json();
        isOrdering = false;
        message.textContent = "Ошибка оформления заказа: " + data.error;
        renderProducts();
        renderCart();
        return;
    }

    cartItems.forEach((item) => {
        const product = findProduct(item.id);
        if (product) {
            product.stock = product.stock - item.quantity;
        }
    });

    const savedOrder = {
        items: items,
        delivery: delivery,
        totalPrice: totalSum,
        discount: discountSum,
        createdAt: body.createdAt
    };

    orders.push(savedOrder);
    cartItems = [];
    isOrdering = false;
    message.textContent = "Заказ оформлен";
    saveState();
    renderProducts();
    renderCart();
    renderOrders();
}

clearCartButton.addEventListener("click", clearCart);
checkoutButton.addEventListener("click", checkoutOrder);

deliveryInputs.forEach((input) => {
    input.addEventListener("change", function () {
        delivery = document.querySelector('input[name="delivery"]:checked').value === "delivery";
        renderCart();
    });
});

search.addEventListener("input", renderProducts);
category.addEventListener("change", renderProducts);
sort.addEventListener("change", renderProducts);

showProducts();
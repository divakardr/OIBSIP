// ==========================================
// NEXCALC - SMART CALCULATOR
// Developer: Divakar DR
// ==========================================

const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");

const keypad = document.getElementById("keypad");
const historyList = document.getElementById("historyList");

const historyToggle = document.getElementById("historyToggle");
const historyPanel = document.getElementById("historyPanel");
const clearHistoryButton = document.getElementById("clearHistory");

let expression = "";
let justCalculated = false;

const STORAGE_KEY = "nexcalc-history";

// ==========================================
// DISPLAY HELPERS
// ==========================================

function updateDisplay() {
    expressionDisplay.textContent = expression || "0";
}

function formatNumber(number) {
    if (!Number.isFinite(number)) {
        throw new Error("Invalid calculation");
    }

    const rounded = Number(number.toPrecision(12));

    return Object.is(rounded, -0) ? "0" : String(rounded);
}

function getPreview() {
    if (!expression) {
        return "0";
    }

    try {
        return formatNumber(evaluateExpression(expression));
    } catch {
        return "0";
    }
}

// ==========================================
// EXPRESSION PARSER
// ==========================================

function evaluateExpression(input) {
    const tokens = tokenize(input);

    let position = 0;

    function current() {
        return tokens[position];
    }

    function eat(type) {
        if (current()?.type === type) {
            return tokens[position++];
        }

        return null;
    }

    function expect(type) {
        const token = eat(type);

        if (!token) {
            throw new Error("Invalid expression");
        }

        return token;
    }

    // expression = term (("+" | "-") term)*
    function parseExpression() {
    let value = parseTerm();

    while (current()?.type === "plus" ||
           current()?.type === "minus") {

        const operator = tokens[position++].type;
        const right = parseTerm();

        value = operator === "plus"
            ? value + right
            : value - right;
    }

    return value;
}

    // term = unary (("*" | "/") unary)*
    function parseTerm() {
        let value = parseUnary();

        while (current()?.type === "operator" &&
               (current().value === "*" || current().value === "/")) {

            const operator = tokens[position++].value;
            const right = parseUnary();

            if (operator === "/" && right === 0) {
                throw new Error("Cannot divide by zero");
            }

            value = operator === "*"
                ? value * right
                : value / right;
        }

        return value;
    }

    // unary = ("+" | "-") unary | postfix
    function parseUnary() {
        if (eat("plus")) {
            return parseUnary();
        }

        if (eat("minus")) {
            return -parseUnary();
        }

        return parsePostfix();
    }

    // postfix = primary ("%")*
    function parsePostfix() {
        let value = parsePrimary();

        while (eat("percent")) {
            value = value / 100;
        }

        return value;
    }

    // primary = number | "(" expression ")"
    function parsePrimary() {
        const number = eat("number");

        if (number) {
            return number.value;
        }

        if (eat("left")) {
            const value = parseExpression();
            expect("right");
            return value;
        }

        throw new Error("Invalid expression");
    }

    const answer = parseExpression();

    if (position !== tokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(answer)) {
        throw new Error("Result is too large");
    }

    return answer;
}

// Convert expression text into tokens
function tokenize(input) {
    const tokens = [];
    let index = 0;

    while (index < input.length) {
        const char = input[index];

        if (/\s/.test(char)) {
            index++;
            continue;
        }

        // Numbers including decimals
        if (/[0-9.]/.test(char)) {
            let numberText = "";
            let decimalCount = 0;

            while (index < input.length &&
                   /[0-9.]/.test(input[index])) {

                if (input[index] === ".") {
                    decimalCount++;
                }

                numberText += input[index];
                index++;
            }

            if (decimalCount > 1 || numberText === ".") {
                throw new Error("Invalid number");
            }

            tokens.push({
                type: "number",
                value: Number(numberText)
            });

            continue;
        }

        // Operators
        if (char === "+" || char === "-" ||
            char === "*" || char === "/") {

            if (char === "+") {
                tokens.push({ type: "plus" });
            } else if (char === "-") {
                tokens.push({ type: "minus" });
            } else {
                tokens.push({
                    type: "operator",
                    value: char
                });
            }

            index++;
            continue;
        }

        if (char === "%") {
            tokens.push({ type: "percent" });
            index++;
            continue;
        }

        if (char === "(") {
            tokens.push({ type: "left" });
            index++;
            continue;
        }

        if (char === ")") {
            tokens.push({ type: "right" });
            index++;
            continue;
        }

        throw new Error("Invalid character");
    }

    if (tokens.length === 0) {
        throw new Error("Empty expression");
    }

    return tokens;
}

// ==========================================
// INPUT HANDLING
// ==========================================

function appendValue(value) {

    if (justCalculated) {
        if ("0123456789.".includes(value)) {
            expression = "";
        }

        justCalculated = false;
    }

    const last = expression.slice(-1);

    // Prevent two decimal points in one number
    if (value === ".") {
        const currentNumber = expression.split(/[+\-*/()%]/).pop();

        if (currentNumber.includes(".")) {
            return;
        }

        if (!currentNumber) {
            expression += "0";
        }
    }

    // Prevent invalid consecutive operators
    if ("+-*/".includes(value)) {

        if (!expression && value !== "-") {
            return;
        }

        if ("+-*/".includes(last)) {
            if (value === "-" && last !== "-") {
                expression += value;
            } else {
                expression = expression.slice(0, -1) + value;
            }

            updateDisplay();
            updatePreview();
            return;
        }
    }

    // Do not start a percentage or closing bracket
    if ((value === "%" || value === ")") && !expression) {
        return;
    }

    // Add multiplication when a number follows a closing bracket
    if (value.match(/[0-9(]/) && last === ")") {
        expression += "*";
    }

    // Add multiplication when an opening bracket follows a number
    if (value === "(" && /[0-9%]/.test(last)) {
        expression += "*";
    }

    expression += value;

    updateDisplay();
    updatePreview();
}

// ==========================================
// PREVIEW
// ==========================================

function updatePreview() {
    if (!expression) {
        resultDisplay.textContent = "0";
        return;
    }

    try {
        resultDisplay.textContent =
            formatNumber(evaluateExpression(expression));
    } catch {
        resultDisplay.textContent = " ";
    }
}

// ==========================================
// CLEAR AND DELETE
// ==========================================

function clearCalculator() {
    expression = "";
    justCalculated = false;

    expressionDisplay.textContent = "0";
    resultDisplay.textContent = "0";
}

function deleteLast() {
    if (justCalculated) {
        clearCalculator();
        return;
    }

    expression = expression.slice(0, -1);

    updateDisplay();
    updatePreview();
}

// ==========================================
// POSITIVE / NEGATIVE
// ==========================================

function toggleSign() {
    if (!expression) {
        expression = "-";
    } else if (expression.startsWith("-(") &&
               expression.endsWith(")")) {

        expression = expression.slice(2, -1);

    } else {
        expression = `-(${expression})`;
    }

    justCalculated = false;

    updateDisplay();
    updatePreview();
}

// ==========================================
// CALCULATION
// ==========================================

function calculate() {
    if (!expression) {
        return;
    }

    try {
        const originalExpression = expression;
        const answer = evaluateExpression(expression);
        const formattedAnswer = formatNumber(answer);

        addToHistory(originalExpression, formattedAnswer);

        expression = formattedAnswer;
        expressionDisplay.textContent = originalExpression + " =";
        resultDisplay.textContent = formattedAnswer;

        justCalculated = true;

    } catch (error) {
        resultDisplay.textContent = "Error";
        expressionDisplay.textContent =
            error.message || "Invalid expression";
        justCalculated = false;
    }
}

// ==========================================
// BUTTON EVENTS
// ==========================================

keypad.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const value = button.dataset.value;

    if (action === "clear") {
        clearCalculator();
    } else if (action === "delete") {
        deleteLast();
    } else if (action === "calculate") {
        calculate();
    } else if (action === "sign") {
        toggleSign();
    } else if (value !== undefined) {
        appendValue(value);
    }

});

// ==========================================
// KEYBOARD SUPPORT
// ==========================================

document.addEventListener("keydown", function(event) {

    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        appendValue(key);
        return;
    }

    if (["+", "-", "*", "/", "%", "(", ")"].includes(key)) {
        appendValue(key);
        return;
    }

    if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
        return;
    }

    if (key === "Backspace") {
        deleteLast();
        return;
    }

    if (key === "Escape") {
        clearCalculator();
    }

});

// ==========================================
// HISTORY STORAGE
// ==========================================

function getHistory() {
    try {
        const stored = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(stored) ? stored : [];
    } catch {
        return [];
    }
}

function saveHistory(history) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(history)
        );
    } catch {
        // Calculator still works if browser storage is unavailable.
    }
}

function addToHistory(expressionText, answer) {
    const history = getHistory();

    history.unshift({
        expression: expressionText,
        answer: answer,
        time: Date.now()
    });

    // Keep only the latest 20 calculations
    saveHistory(history.slice(0, 20));

    renderHistory();
}

function renderHistory() {
    const history = getHistory();

    historyList.replaceChildren();

    if (history.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-history";

        const icon = document.createElement("span");
        icon.textContent = "◷";

        const message = document.createElement("p");
        message.textContent = "No calculations yet.";

        const description = document.createElement("small");
        description.textContent = "Your results will appear here.";

        empty.append(icon, message, description);
        historyList.appendChild(empty);

        return;
    }

    history.forEach(function(item) {

        const entry = document.createElement("div");
        entry.className = "history-item";
        entry.tabIndex = 0;
        entry.setAttribute("role", "button");
        entry.setAttribute("aria-label",
            `Use ${item.expression} equals ${item.answer}`);

        const expressionText = document.createElement("div");
        expressionText.className = "history-expression";
        expressionText.textContent = item.expression;

        const answerText = document.createElement("div");
        answerText.className = "history-answer";
        answerText.textContent = "= " + item.answer;

        entry.append(expressionText, answerText);

        function reuseCalculation() {
            expression = item.answer;
            justCalculated = false;

            updateDisplay();
            updatePreview();
        }

        entry.addEventListener("click", reuseCalculation);

        entry.addEventListener("keydown", function(event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                reuseCalculation();
            }
        });

        historyList.appendChild(entry);

    });
}

// ==========================================
// HISTORY CONTROLS
// ==========================================

historyToggle.addEventListener("click", function() {
    historyPanel.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
});

clearHistoryButton.addEventListener("click", function() {
    saveHistory([]);
    renderHistory();
});

// ==========================================
// INITIALIZE
// ==========================================

renderHistory();
updateDisplay();
updatePreview();
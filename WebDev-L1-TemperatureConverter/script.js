
const temperatureInput = document.getElementById("temperature");
const fromUnit = document.getElementById("fromUnit");
const toUnit = document.getElementById("toUnit");

const convertBtn = document.getElementById("convertBtn");
const swapBtn = document.getElementById("swapBtn");
const resetBtn = document.getElementById("resetBtn");

const result = document.getElementById("result");
const resultUnit = document.getElementById("resultUnit");
const errorMessage = document.getElementById("errorMessage");

// Unit symbols
const symbols = {
    Celsius: "°C",
    Fahrenheit: "°F",
    Kelvin: "K"
};

// Convert temperature to Celsius first
function toCelsius(value, unit) {

    if (unit === "Celsius") {
        return value;
    }

    if (unit === "Fahrenheit") {
        return (value - 32) * 5 / 9;
    }

    if (unit === "Kelvin") {
        return value - 273.15;
    }
}

// Convert Celsius to the selected unit
function fromCelsius(value, unit) {

    if (unit === "Celsius") {
        return value;
    }

    if (unit === "Fahrenheit") {
        return (value * 9 / 5) + 32;
    }

    if (unit === "Kelvin") {
        return value + 273.15;
    }
}

// Main conversion function
function convertTemperature() {

    const inputValue = temperatureInput.value.trim();

    errorMessage.textContent = "";

    if (inputValue === "") {
        showError("Please enter a temperature.");
        return;
    }

    const temperature = Number(inputValue);

    if (!Number.isFinite(temperature)) {
        showError("Please enter a valid temperature.");
        return;
    }

    const selectedFrom = fromUnit.value;
    const selectedTo = toUnit.value;

    // Kelvin cannot be negative
    if (selectedFrom === "Kelvin" && temperature < 0) {
        showError("Kelvin temperature cannot be below 0 K.");
        return;
    }

    // Celsius cannot be below absolute zero
    if (selectedFrom === "Celsius" && temperature < -273.15) {
        showError("Celsius cannot be below -273.15 °C.");
        return;
    }

    // Fahrenheit cannot be below absolute zero
    if (selectedFrom === "Fahrenheit" && temperature < -459.67) {
        showError("Fahrenheit cannot be below -459.67 °F.");
        return;
    }

    // Convert to Celsius
    const celsiusValue = toCelsius(temperature, selectedFrom);

    // Convert from Celsius to target unit
    const convertedValue = fromCelsius(celsiusValue, selectedTo);

    // Display result
    const formattedResult = Number(convertedValue.toFixed(4));

    result.textContent = `${formattedResult} ${symbols[selectedTo]}`;

    resultUnit.textContent =
        `${temperature} ${symbols[selectedFrom]} = ${formattedResult} ${symbols[selectedTo]}`;

}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    result.textContent = "--";
    resultUnit.textContent = "Please correct the input.";
}

// Swap units
swapBtn.addEventListener("click", function () {

    const temporary = fromUnit.value;

    fromUnit.value = toUnit.value;
    toUnit.value = temporary;

    if (temperatureInput.value.trim() !== "") {
        convertTemperature();
    }

});

// Reset converter
resetBtn.addEventListener("click", function () {

    temperatureInput.value = "";

    fromUnit.value = "Celsius";
    toUnit.value = "Fahrenheit";

    result.textContent = "--";
    resultUnit.textContent = "Your result will appear here";

    errorMessage.textContent = "";

});

// Convert button
convertBtn.addEventListener("click", convertTemperature);

// Press Enter to convert
temperatureInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        convertTemperature();
    }

});

// Get HTML elements
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const message = document.getElementById("message");
const weatherResult = document.getElementById("weather-result");

// Weather code descriptions and icons
function getWeatherInfo(code) {

    const weatherTypes = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Fog", "🌫️"],
        48: ["Depositing Rime Fog", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Moderate Drizzle", "🌦️"],
        55: ["Heavy Drizzle", "🌧️"],
        61: ["Slight Rain", "🌧️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        71: ["Slight Snow", "🌨️"],
        73: ["Moderate Snow", "❄️"],
        75: ["Heavy Snow", "❄️"],
        77: ["Snow Grains", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Showers", "🌧️"],
        82: ["Heavy Showers", "⛈️"],
        85: ["Snow Showers", "🌨️"],
        86: ["Heavy Snow Showers", "❄️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with Hail", "⛈️"],
        99: ["Heavy Thunderstorm with Hail", "⛈️"]
    };

    return weatherTypes[code] || ["Unknown Weather", "🌡️"];
}

// Format date safely using the calendar date returned by API
function formatDate(dateString) {

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short"
    });
}

// Search city when form is submitted
searchForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const city = cityInput.value.trim();

    // Input validation
    if (city === "") {
        showError("Please enter a city name.");
        cityInput.focus();
        return;
    }

    if (!/^[a-zA-Z\s.'-]+$/.test(city)) {
        showError("Please enter a valid city name.");
        cityInput.focus();
        return;
    }

    await searchWeather(city);
});

// Display error messages
function showError(text) {
    message.textContent = text;
    message.style.color = "#dc2626";
}

// Search weather using async/await
async function searchWeather(city) {

    try {

        searchBtn.disabled = true;
        searchBtn.textContent = "Searching...";
        message.textContent = "Loading weather information...";
        message.style.color = "#2563eb";

        weatherResult.hidden = true;

        // Step 1: Find city coordinates
        const geoURL =
            "https://geocoding-api.open-meteo.com/v1/search?" +
            new URLSearchParams({
                name: city,
                count: 1,
                language: "en",
                format: "json"
            });

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("Unable to search for this city.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Please check the spelling.");
        }

        const location = geoData.results[0];

        // Step 2: Get weather using latitude and longitude
        const weatherURL =
            "https://api.open-meteo.com/v1/forecast?" +
            new URLSearchParams({
                latitude: location.latitude,
                longitude: location.longitude,
                current: [
                    "temperature_2m",
                    "relative_humidity_2m",
                    "apparent_temperature",
                    "precipitation",
                    "weather_code",
                    "wind_speed_10m"
                ].join(","),
                daily: [
                    "weather_code",
                    "temperature_2m_max",
                    "temperature_2m_min"
                ].join(","),
                forecast_days: 5,
                timezone: "auto"
            });

        const weatherResponse = await fetch(weatherURL);

        if (!weatherResponse.ok) {
            throw new Error("Unable to get weather data. Try again.");
        }

        const weatherData = await weatherResponse.json();

        if (!weatherData.current || !weatherData.daily) {
            throw new Error("Weather information is unavailable.");
        }

        // Step 3: Display weather
        displayWeather(location, weatherData);

        message.textContent = "";

    } catch (error) {

        showError(error.message || "Something went wrong. Please try again.");

    } finally {

        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// Display current weather dynamically
function displayWeather(location, data) {

    const current = data.current;

    const info = getWeatherInfo(current.weather_code);

    const cityName = document.getElementById("city-name");

    const dateElement = document.getElementById("current-date");

    cityName.textContent =
        location.name +
        (location.admin1 ? ", " + location.admin1 : "") +
        (location.country ? ", " + location.country : "");

    dateElement.textContent =
        "Local date: " + formatDate(current.time.split("T")[0]);

    document.getElementById("weather-icon").textContent =
        info[1];

    document.getElementById("temperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;

    document.getElementById("weather-description").textContent =
        info[0];

    document.getElementById("feels-like").textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("wind-speed").textContent =
        `${current.wind_speed_10m} km/h`;

    document.getElementById("precipitation").textContent =
        `${current.precipitation} mm`;

    // Display five-day forecast
    displayForecast(data.daily);

    weatherResult.hidden = false;
}

// Create forecast cards dynamically
function displayForecast(daily) {

    const forecastList = document.getElementById("forecast-list");

    forecastList.innerHTML = "";

    for (let i = 0; i < daily.time.length; i++) {

        const info = getWeatherInfo(daily.weather_code[i]);

        const card = document.createElement("div");

        card.className = "forecast-card";

        const date = document.createElement("h3");
        date.textContent = formatDate(daily.time[i]);

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = info[1];

        const description = document.createElement("p");
        description.textContent = info[0];

        const temperature = document.createElement("strong");
        temperature.textContent =
            `${Math.round(daily.temperature_2m_max[i])}° / ` +
            `${Math.round(daily.temperature_2m_min[i])}°`;

        card.append(date, icon, description, temperature);

        forecastList.appendChild(card);
    }
}

const searchInput = document.getElementById("searchInput");
const cityFilter = document.getElementById("cityFilter");
const clearButton = document.getElementById("clearButton");
const jobList = document.getElementById("jobList");
const jobCount = document.getElementById("jobCount");
const loading = document.getElementById("loading");
const emptyState = document.getElementById("emptyState");

let allJobs = [];

const CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai"
};

function normalizeCity(city) {
    const value = String(city || "").trim();
    return CITY_ALIASES[value.toLowerCase()] ||
        value.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
}

function minYears(experience) {
    const value = String(experience || "").toLowerCase();

    if (value.includes("fresher") || value.includes("intern")) {
        return 0;
    }

    const numbers = value.match(/\d+/g);

    return numbers ? Math.min(...numbers.map(Number)) : null;
}

function isFresher(job) {
    const years = minYears(job.experience);
    return years !== null && years <= 1;
}

function dedupe(jobs) {
    const seen = new Set();

    return jobs.filter(job => {
        const key = [
            job.company,
            job.title,
            job.city
        ].map(value => String(value || "").trim().toLowerCase())
         .join("|");

        if (seen.has(key)) return false;

        seen.add(key);
        return true;
    });
}

function loadCities(jobs) {
    const cities = [...new Set(
        jobs.map(job => normalizeCity(job.city))
    )].sort();

    cities.forEach(city => {
        const option = document.createElement("option");
        option.value = city;
        option.textContent = city;
        cityFilter.appendChild(option);
    });
}

function displayJobs(jobs) {
    jobList.innerHTML = "";

    jobCount.textContent = `${jobs.length} jobs found`;

    if (jobs.length === 0) {
        emptyState.classList.remove("hidden");
        return;
    }

    emptyState.classList.add("hidden");

    jobs.forEach(job => {
        const card = document.createElement("article");
        card.className = "job-card";

        const safeTitle = escapeHTML(job.title);
        const safeCompany = escapeHTML(job.company);
        const safeCity = escapeHTML(normalizeCity(job.city));
        const safeExperience = escapeHTML(job.experience);
        const safeId = escapeHTML(job.id || "Job");

        const date = new Date(job.posted_on + "T00:00:00");

        const formattedDate = Number.isNaN(date.getTime())
            ? "Date unavailable"
            : date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });

        card.innerHTML = `
            <div class="job-top">
                <span class="job-tag">Fresher Friendly</span>
                <span class="job-id">${safeId}</span>
            </div>

            <h3>${safeTitle}</h3>
            <p class="company">${safeCompany}</p>

            <div class="job-details">
                <span>📍 ${safeCity}</span>
                <span>💼 ${safeExperience}</span>
            </div>

            <p class="job-date">Posted: ${formattedDate}</p>

            <a class="apply-btn"
               href="${getSafeJobURL(job.url)}"
               target="_blank"
               rel="noopener noreferrer">
               Apply Now →
            </a>
        `;

        jobList.appendChild(card);
    });
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getSafeJobURL(value) {
    try {
        const url = new URL(value);

        if (url.protocol === "https:" || url.protocol === "http:") {
            return escapeHTML(url.href);
        }
    } catch (error) {
        // Invalid URL
    }

    return "#";
}

function filterJobs() {
    const query = searchInput.value.trim().toLowerCase();
    const selectedCity = cityFilter.value;

    const filtered = allJobs.filter(job => {
        const matchesSearch =
            job.title.toLowerCase().includes(query) ||
            job.company.toLowerCase().includes(query);

        const matchesCity =
            !selectedCity ||
            normalizeCity(job.city) === selectedCity;

        return isFresher(job) && matchesSearch && matchesCity;
    });

    displayJobs(filtered);
}

async function initializeJobs() {
    try {
        const response = await fetch("data/jobs.json");

        if (!response.ok) {
            throw new Error("Could not load job data.");
        }

        const jobs = await response.json();

        if (!Array.isArray(jobs)) {
            throw new Error("Job data must be a JSON array.");
        }

        allJobs = dedupe(jobs.filter(job => isFresher(job)))
            .map(job => ({
                ...job,
                city: normalizeCity(job.city)
            }))
            .sort((a, b) =>
                String(b.posted_on || "").localeCompare(
                    String(a.posted_on || "")
                )
            );

        loadCities(allJobs);
        displayJobs(allJobs);

        loading.classList.add("hidden");

    } catch (error) {
        loading.textContent =
            "Unable to load jobs. Please run the project using a local server.";
        console.error(error);
        jobCount.textContent = "Unable to load jobs";
    }
}

searchInput.addEventListener("input", filterJobs);
cityFilter.addEventListener("change", filterJobs);

clearButton.addEventListener("click", () => {
    searchInput.value = "";
    cityFilter.value = "";
    filterJobs();
});

initializeJobs();

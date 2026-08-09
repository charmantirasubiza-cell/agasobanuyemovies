```javascript
/* =========================================================
   AGASOBANUYE MOVIES
   ADMIN.JS
   Connected to admin.html
   ========================================================= */

"use strict";

/* =========================================================
   CONFIGURATION
   ========================================================= */

const ADMIN_EMAIL = "admin@agasobanuye.com";
const ADMIN_PASSWORD = "admin123";

const DB_NAME = "AgasobanuyeMoviesDB";
const DB_VERSION = 1;

let db = null;
let posterPreviewURL = null;
let videoPreviewURL = null;

/* =========================================================
   DOM HELPER
   ========================================================= */

function $(id) {
    return document.getElementById(id);
}

function escapeHTML(value) {
    if (value === null || value === undefined) return "";

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/* =========================================================
   INDEXEDDB
   Used so poster/video files can remain available
   between admin.html and index.html.
   ========================================================= */

function openDatabase() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function (event) {

            const database = event.target.result;

            if (!database.objectStoreNames.contains("movies")) {
                const moviesStore = database.createObjectStore(
                    "movies",
                    { keyPath: "id" }
                );

                moviesStore.createIndex(
                    "title",
                    "title",
                    { unique: false }
                );

                moviesStore.createIndex(
                    "type",
                    "type",
                    { unique: false }
                );
            }

            if (!database.objectStoreNames.contains("categories")) {
                database.createObjectStore(
                    "categories",
                    { keyPath: "id" }
                );
            }

            if (!database.objectStoreNames.contains("interpreters")) {
                database.createObjectStore(
                    "interpreters",
                    { keyPath: "id" }
                );
            }

            if (!database.objectStoreNames.contains("users")) {
                database.createObjectStore(
                    "users",
                    { keyPath: "id" }
                );
            }

            if (!database.objectStoreNames.contains("ratings")) {
                database.createObjectStore(
                    "ratings",
                    { keyPath: "id" }
                );
            }
        };

        request.onsuccess = function () {
            db = request.result;
            resolve(db);
        };

        request.onerror = function () {
            reject(request.error);
        };
    });
}

/* =========================================================
   GENERIC DATABASE FUNCTIONS
   ========================================================= */

function addToStore(storeName, data) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        const store = transaction.objectStore(storeName);

        const request = store.put(data);

        request.onsuccess = () => resolve(data);

        request.onerror = () => reject(request.error);
    });
}

function getAllFromStore(storeName) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            storeName,
            "readonly"
        );

        const store = transaction.objectStore(storeName);

        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

function deleteFromStore(storeName, id) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        const store = transaction.objectStore(storeName);

        const request = store.delete(id);

        request.onsuccess = () => resolve();

        request.onerror = () => reject(request.error);
    });
}

/* =========================================================
   LOGIN
   ========================================================= */

function checkLogin() {

    const loggedIn =
        sessionStorage.getItem("agasobanuyeAdminLoggedIn");

    if (loggedIn === "true") {

        if ($("loginPage")) {
            $("loginPage").classList.add("hidden");
        }

        if ($("adminPage")) {
            $("adminPage").classList.remove("hidden");
        }

        return true;
    }

    if ($("loginPage")) {
        $("loginPage").classList.remove("hidden");
    }

    if ($("adminPage")) {
        $("adminPage").classList.add("hidden");
    }

    return false;
}

function setupLogin() {

    const form = $("loginForm");

    if (!form) return;

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const email =
            $("loginEmail").value.trim();

        const password =
            $("loginPassword").value;

        const message =
            $("loginMessage");

        if (
            email === ADMIN_EMAIL &&
            password === ADMIN_PASSWORD
        ) {

            sessionStorage.setItem(
                "agasobanuyeAdminLoggedIn",
                "true"
            );

            message.className =
                "message success";

            message.textContent =
                "Login successful.";

            setTimeout(() => {

                $("loginPage").classList.add("hidden");
                $("adminPage").classList.remove("hidden");

                loadEverything();

            }, 300);

        } else {

            message.className =
                "message error";

            message.textContent =
                "Email cyangwa password si byo.";
        }
    });
}

/* =========================================================
   LOGOUT
   ========================================================= */

function setupLogout() {

    const button = $("logoutButton");

    if (!button) return;

    button.addEventListener("click", function () {

        sessionStorage.removeItem(
            "agasobanuyeAdminLoggedIn"
        );

        location.reload();
    });
}

/* =========================================================
   NAVIGATION
   ========================================================= */

function setupNavigation() {

    const buttons =
        document.querySelectorAll(".nav-btn");

    buttons.forEach(button => {

        button.addEventListener("click", function () {

            const section =
                this.dataset.section;

            buttons.forEach(btn => {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            document
                .querySelectorAll(".admin-section")
                .forEach(element => {
                    element.classList.add("hidden");
                });

            const target =
                $("section-" + section);

            if (target) {
                target.classList.remove("hidden");
            }

            if (section === "dashboard") {
                loadDashboard();
            }

            if (section === "movies") {
                loadMovies();
            }

            if (section === "categories") {
                loadCategories();
            }

            if (section === "interpreters") {
                loadInterpreters();
            }

            if (section === "users") {
                loadUsers();
            }

            if (section === "ratings") {
                loadRatings();
            }
        });
    });
}

/* =========================================================
   POSTER PREVIEW
   ========================================================= */

function setupPosterPreview() {

    const input = $("posterFile");

    if (!input) return;

    input.addEventListener("change", function () {

        const file = this.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {

            showMessage(
                "movieMessage",
                "Poster igomba kuba image.",
                "error"
            );

            this.value = "";
            return;
        }

        if (posterPreviewURL) {
            URL.revokeObjectURL(posterPreviewURL);
        }

        posterPreviewURL =
            URL.createObjectURL(file);

        $("posterPreview").src =
            posterPreviewURL;

        $("posterPreviewBox")
            .style.display = "block";
    });
}

/* =========================================================
   VIDEO PREVIEW
   ========================================================= */

function setupVideoPreview() {

    const input = $("videoFile");

    if (!input) return;

    input.addEventListener("change", function () {

        const file = this.files[0];

        if (!file) return;

        if (!file.type.startsWith("video/")) {

            showMessage(
                "movieMessage",
                "Video file si yo.",
                "error"
            );

            this.value = "";
            return;
        }

        if (videoPreviewURL) {
            URL.revokeObjectURL(videoPreviewURL);
        }

        videoPreviewURL =
            URL.createObjectURL(file);

        $("videoPreview").src =
            videoPreviewURL;

        $("videoPreviewBox")
            .style.display = "block";
    });
}

/* =========================================================
   MESSAGE
   ========================================================= */

function showMessage(id, text, type) {

    const element = $(id);

    if (!element) return;

    element.className =
        "message " + type;

    element.textContent = text;
}

/* =========================================================
   CATEGORIES
   ========================================================= */

async function loadCategories() {

    const categories =
        await getAllFromStore("categories");

    const list =
        $("categoryList");

    const select =
        $("movieCategory");

    if (list) {

        if (categories.length === 0) {

            list.innerHTML =
                "<p style='color:#888'>No categories yet.</p>";

        } else {

            list.innerHTML =
                categories.map(category => {

                    return `
                        <div class="item">

                            <span>
                                ${escapeHTML(category.name)}
                            </span>

                            <button
                                type="button"
                                onclick="removeCategory('${category.id}')">
                                ✕
                            </button>

                        </div>
                    `;

                }).join("");
        }
    }

    if (select) {

        select.innerHTML =
            `<option value="">Select category</option>`;

        categories.forEach(category => {

            const option =
                document.createElement("option");

            option.value =
                category.id;

            option.textContent =
                category.name;

            select.appendChild(option);
        });
    }

    updateDashboardStats();
}

/* =========================================================
   ADD CATEGORY
   ========================================================= */

function setupCategoryForm() {

    const form =
        $("categoryForm");

    if (!form) return;

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const input =
            $("categoryName");

        const name =
            input.value.trim();

        if (!name) return;

        const categories =
            await getAllFromStore("categories");

        const exists =
            categories.some(
                category =>
                    category.name.toLowerCase() ===
                    name.toLowerCase()
            );

        if (exists) {

            alert("Category irahariho.");

            return;
        }

        await addToStore(
            "categories",
            {
                id: generateID(),
                name: name,
                createdAt: Date.now()
            }
        );

        input.value = "";

        await loadCategories();
        await loadUploadSelects();
    });
}

/* =========================================================
   REMOVE CATEGORY
   ========================================================= */

async function removeCategory(id) {

    const confirmed =
        confirm("Delete this category?");

    if (!confirmed) return;

    await deleteFromStore(
        "categories",
        id
    );

    await loadCategories();
}

/* =========================================================
   INTERPRETERS
   ========================================================= */

async function loadInterpreters() {

    const interpreters =
        await getAllFromStore("interpreters");

    const list =
        $("interpreterList");

    const select =
        $("movieInterpreter");

    if (list) {

        if (interpreters.length === 0) {

            list.innerHTML =
                "<p style='color:#888'>No interpreters yet.</p>";

        } else {

            list.innerHTML =
                interpreters.map(interpreter => {

                    return `
                        <div class="item">

                            <span>
                                ${escapeHTML(interpreter.name)}
                            </span>

                            <button
                                type="button"
                                onclick="removeInterpreter('${interpreter.id}')">
                                ✕
                            </button>

                        </div>
                    `;

                }).join("");
        }
    }

    if (select) {

        select.innerHTML =
            `<option value="">Select interpreter</option>`;

        interpreters.forEach(interpreter => {

            const option =
                document.createElement("option");

            option.value =
                interpreter.id;

            option.textContent =
                interpreter.name;

            select.appendChild(option);
        });
    }
}

/* =========================================================
   ADD INTERPRETER
   ========================================================= */

function setupInterpreterForm() {

    const form =
        $("interpreterForm");

    if (!form) return;

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const input =
            $("interpreterName");

        const name =
            input.value.trim();

        if (!name) return;

        const interpreters =
            await getAllFromStore("interpreters");

        const exists =
            interpreters.some(
                interpreter =>
                    interpreter.name.toLowerCase() ===
                    name.toLowerCase()
            );

        if (exists) {

            alert("Uyu musobanuzi arahari.");

            return;
        }

        await addToStore(
            "interpreters",
            {
                id: generateID(),
                name: name,
                createdAt: Date.now()
            }
        );

        input.value = "";

        await loadInterpreters();
    });
}

/* =========================================================
   REMOVE INTERPRETER
   ========================================================= */

async function removeInterpreter(id) {

    const confirmed =
        confirm("Delete this interpreter?");

    if (!confirmed) return;

    await deleteFromStore(
        "interpreters",
        id
    );

    await loadInterpreters();
}

/* =========================================================
   TYPE CHANGE
   MOVIE / SERIES
   ========================================================= */

function setupMovieType() {

    const type =
        $("movieType");

    if (!type) return;

    type.addEventListener("change", function () {

        const episodes =
            $("episodesSection");

        if (!episodes) return;

        if (this.value === "series") {

            episodes.classList.remove("hidden");

            if (
                $("episodesList") &&
                $("episodesList").children.length === 0
            ) {
                addEpisode();
            }

        } else {

            episodes.classList.add("hidden");
        }
    });
}

/* =========================================================
   EPISODES
   ========================================================= */

let episodeCounter = 0;

function addEpisode() {

    episodeCounter++;

    const list =
        $("episodesList");

    if (!list) return;

    const row =
        document.createElement("div");

    row.className =
        "episode-row";

    row.dataset.episode =
        episodeCounter;

    row.innerHTML = `

        <div class="episode-number">
            EP ${episodeCounter}
        </div>

        <input
            type="text"
            class="episode-title"
            placeholder="Episode title">

        <input
            type="file"
            class="episode-video"
            accept="video/*">

        <button
            type="button"
            class="danger-btn remove-episode">
            Remove
        </button>

    `;

    list.appendChild(row);

    const removeButton =
        row.querySelector(".remove-episode");

    removeButton.addEventListener(
        "click",
        function () {
            row.remove();
        }
    );
}

function setupEpisodes() {

    const button =
        $("addEpisodeButton");

    if (!button) return;

    button.addEventListener(
        "click",
        addEpisode
    );
}

/* =========================================================
   GET EPISODES
   ========================================================= */

function collectEpisodes() {

    const rows =
        document.querySelectorAll(
            ".episode-row"
        );

    const episodes = [];

    rows.forEach((row, index) => {

        const titleInput =
            row.querySelector(".episode-title");

        const videoInput =
            row.querySelector(".episode-video");

        const title =
            titleInput ?
            titleInput.value.trim() :
            "";

        const file =
            videoInput &&
            videoInput.files.length > 0 ?
            videoInput.files[0] :
            null;

        if (title || file) {

            episodes.push({
                number: index + 1,
                title: title || `Episode ${index + 1}`,
                video: file
            });
        }
    });

    return episodes;
}

/* =========================================================
   MOVIE FORM
   ========================================================= */

function setupMovieForm() {

    const form =
        $("movieForm");

    if (!form) return;

    form.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            try {

                const title =
                    $("movieTitle").value.trim();

                const type =
                    $("movieType").value;

                const categoryId =
                    $("movieCategory").value;

                const interpreterId =
                    $("movieInterpreter").value;

                const rating =
                    Number(
                        $("movieRating").value || 0
                    );

                const year =
                    Number(
                        $("movieYear").value ||
                        new Date().getFullYear()
                    );

                const description =
                    $("movieDescription").value.trim();

                const posterInput =
                    $("posterFile");

                const videoInput =
                    $("videoFile");

                if (!title) {
                    showMessage(
                        "movieMessage",
                        "Andika izina rya film.",
                        "error"
                    );
                    return;
                }

                if (!categoryId) {
                    showMessage(
                        "movieMessage",
                        "Hitamo category.",
                        "error"
                    );
                    return;
                }

                if (!interpreterId) {
                    showMessage(
                        "movieMessage",
                        "Hitamo umusobanuzi.",
                        "error"
                    );
                    return;
                }

                if (
                    !posterInput.files ||
                    posterInput.files.length === 0
                ) {

                    showMessage(
                        "movieMessage",
                        "Hitamo poster.",
                        "error"
                    );

                    return;
                }

                if (
                    type === "movie" &&
                    (
                        !videoInput.files ||
                        videoInput.files.length === 0
                    )
                ) {

                    showMessage(
                        "movieMessage",
                        "Hitamo video ya film.",
                        "error"
                    );

                    return;
                }

                const categories =
                    await getAllFromStore(
                        "categories"
                    );

                const interpreters =
                    await getAllFromStore(
                        "interpreters"
                    );

                const category =
                    categories.find(
                        item =>
                            item.id === categoryId
                    );

                const interpreter =
                    interpreters.find(
                        item =>
                            item.id === interpreterId
                    );

                const episodes =
                    type === "series"
                    ? collectEpisodes()
                    : [];

                const movie = {

                    id: generateID(),

                    title: title,

                    type: type,

                    categoryId: categoryId,

                    categoryName:
                        category ?
                        category.name :
                        "",

                    interpreterId:
                        interpreterId,

                    interpreterName:
                        interpreter ?
                        interpreter.name :
                        "",

                    rating:
                        Math.max(
                            0,
                            Math.min(10, rating)
                        ),

                    year: year,

                    description:
                        description,

                    poster:
                        posterInput.files[0],

                    video:
                        type === "movie"
                        ? videoInput.files[0]
                        : null,

                    episodes:
                        episodes,

                    createdAt:
                        Date.now()
                };

                await addToStore(
                    "movies",
                    movie
                );

                showMessage(
                    "movieMessage",
                    "Movie yabitswe neza!",
                    "success"
                );

                await loadEverything();

                setTimeout(() => {
                    clearMovieForm();
                }, 700);

            } catch (error) {

                console.error(error);

                showMessage(
                    "movieMessage",
                    "Habaye ikibazo mu kubika film.",
                    "error"
                );
            }
        }
    );
}

/* =========================================================
   CLEAR MOVIE FORM
   ========================================================= */

function clearMovieForm() {

    const form =
        $("movieForm");

    if (form) {
        form.reset();
    }

    if ($("posterPreview")) {
        $("posterPreview").removeAttribute("src");
    }

    if ($("videoPreview")) {
        $("videoPreview").removeAttribute("src");
    }

    if ($("posterPreviewBox")) {
        $("posterPreviewBox").style.display =
            "none";
    }

    if ($("videoPreviewBox")) {
        $("videoPreviewBox").style.display =
            "none";
    }

    if ($("episodesList")) {
        $("episodesList").innerHTML = "";
    }

    if ($("episodesSection")) {
        $("episodesSection")
            .classList.add("hidden");
    }

    episodeCounter = 0;

    showMessage(
        "movieMessage",
        "",
        ""
    );
}

/* =========================================================
   CLEAR BUTTON
   ========================================================= */

function setupClearMovieButton() {

    const button =
        $("clearMovieButton");

    if (!button) return;

    button.addEventListener(
        "click",
        clearMovieForm
    );
}

/* =========================================================
   MOVIES TABLE
   ========================================================= */

async function loadMovies() {

    const movies =
        await getAllFromStore("movies");

    const table =
        $("moviesTable");

    if (!table) return;

    if (movies.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="7"
                    style="text-align:center;color:#888">
                    No movies uploaded yet.
                </td>
            </tr>
        `;

        return;
    }

    movies.sort(
        (a, b) =>
            (b.createdAt || 0) -
            (a.createdAt || 0)
    );

    table.innerHTML =
        movies.map(movie => {

            const posterURL =
                movie.poster
                ? URL.createObjectURL(movie.poster)
                : "";

            return `

                <tr>

                    <td>
                        ${
                            posterURL
                            ? `
                                <img
                                    class="poster-small"
                                    src="${posterURL}"
                                    alt="">
                              `
                            : "No poster"
                        }
                    </td>

                    <td>
                        ${escapeHTML(movie.title)}
                    </td>

                    <td>
                        ${
                            movie.type === "series"
                            ? '<span class="badge badge-green">Series</span>'
                            : '<span class="badge badge-red">Movie</span>'
                        }
                    </td>

                    <td>
                        ${escapeHTML(movie.categoryName)}
                    </td>

                    <td>
                        ${escapeHTML(movie.interpreterName)}
                    </td>

                    <td>
                        ${Number(movie.rating || 0).toFixed(1)}
                    </td>

                    <td>

                        <button
                            class="danger-btn"
                            type="button"
                            onclick="removeMovie('${movie.id}')">
                            Delete
                        </button>

                    </td>

                </tr>
            `;

        }).join("");
}

/* =========================================================
   DELETE MOVIE
   ========================================================= */

async function removeMovie(id) {

    const confirmed =
        confirm(
            "Urashaka koko gusiba iyi movie?"
        );

    if (!confirmed) return;

    try {

        await deleteFromStore(
            "movies",
            id
        );

        await loadMovies();
        await loadDashboard();

        alert("Movie yasibwe.");

    } catch (error) {

        console.error(error);

        alert(
            "Ntibyashobotse gusiba movie."
        );
    }
}

/* =========================================================
   DASHBOARD
   ========================================================= */

async function loadDashboard() {

    const movies =
        await getAllFromStore("movies");

    const categories =
        await getAllFromStore("categories");

    const users =
        await getAllFromStore("users");

    const series =
        movies.filter(
            movie =>
                movie.type === "series"
        );

    if ($("statMovies")) {
        $("statMovies").textContent =
            movies.filter(
                movie =>
                    movie.type === "movie"
            ).length;
    }

    if ($("statSeries")) {
        $("statSeries").textContent =
            series.length;
    }

    if ($("statCategories")) {
        $("statCategories").textContent =
            categories.length;
    }

    if ($("statUsers")) {
        $("statUsers").textContent =
            users.length;
    }

    const latest =
        $("dashboardLatest");

    if (!latest) return;

    if (movies.length === 0) {

        latest.innerHTML =
            "<p style='color:#888'>No uploads yet.</p>";

        return;
    }

    movies.sort(
        (a, b) =>
            (b.createdAt || 0) -
            (a.createdAt || 0)
    );

    const newest =
        movies.slice(0, 5);

    latest.innerHTML =
        newest.map(movie => {

            return `
                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        gap:15px;
                        padding:12px 0;
                        border-bottom:1px solid #292838;
                    ">

                    <strong>
                        ${escapeHTML(movie.title)}
                    </strong>

                    <span style="color:#999">
                        ${
                            movie.type === "series"
                            ? "Series"
                            : "Movie"
                        }
                    </span>

                </div>
            `;

        }).join("");
}

/* =========================================================
   STATS
   ========================================================= */

async function updateDashboardStats() {

    const movies =
        await getAllFromStore("movies");

    const categories =
        await getAllFromStore("categories");

    const users =
        await getAllFromStore("users");

    if ($("statMovies")) {

        $("statMovies").textContent =
            movies.filter(
                movie =>
                    movie.type === "movie"
            ).length;
    }

    if ($("statSeries")) {

        $("statSeries").textContent =
            movies.filter(
                movie =>
                    movie.type === "series"
            ).length;
    }

    if ($("statCategories")) {

        $("statCategories").textContent =
            categories.length;
    }

    if ($("statUsers")) {

        $("statUsers").textContent =
            users.length;
    }
}

/* =========================================================
   USERS
   ========================================================= */

async function loadUsers() {

    const users =
        await getAllFromStore("users");

    const table =
        $("usersTable");

    if (!table) return;

    if (users.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="4"
                    style="text-align:center;color:#888">
                    No users yet.
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML =
        users.map(user => {

            const date =
                user.createdAt
                ? new Date(
                    user.createdAt
                  ).toLocaleDateString()
                : "";

            return `

                <tr>

                    <td>
                        ${escapeHTML(user.name || "")}
                    </td>

                    <td>
                        ${escapeHTML(user.email || "")}
                    </td>

                    <td>
                        ${date}
                    </td>

                    <td>

                        <button
                            class="danger-btn"
                            onclick="removeUser('${user.id}')">
                            Delete
                        </button>

                    </td>

                </tr>
            `;

        }).join("");
}

/* =========================================================
   DELETE USER
   ========================================================= */

async function removeUser(id) {

    if (!confirm("Delete this user?")) {
        return;
    }

    await deleteFromStore(
        "users",
        id
    );

    await loadUsers();
    await updateDashboardStats();
}

/* =========================================================
   RATINGS
   ========================================================= */

async function loadRatings() {

    const ratings =
        await getAllFromStore("ratings");

    const list =
        $("ratingsList");

    if (!list) return;

    if (ratings.length === 0) {

        list.innerHTML =
            "<p style='color:#888'>No ratings yet.</p>";

        return;
    }

    list.innerHTML =
        ratings.map(rating => {

            return `

                <div
                    class="item"
                    style="
                        width:100%;
                        justify-content:space-between;
                    ">

                    <div>

                        <strong>
                            ${escapeHTML(
                                rating.movieTitle || "Movie"
                            )}
                        </strong>

                        <div style="color:#aaa">
                            Rating:
                            ${escapeHTML(
                                rating.value || ""
                            )}
                        </div>

                    </div>

                    <button
                        type="button"
                        onclick="removeRating('${rating.id}')">
                        ✕
                    </button>

                </div>
            `;

        }).join("");
}

/* =========================================================
   DELETE RATING
   ========================================================= */

async function removeRating(id) {

    if (!confirm("Delete this rating?")) {
        return;
    }

    await deleteFromStore(
        "ratings",
        id
    );

    await loadRatings();
}

/* =========================================================
   LOAD UPLOAD SELECTS
   ========================================================= */

async function loadUploadSelects() {

    await loadCategories();
    await loadInterpreters();
}

/* =========================================================
   ID GENERATOR
   ========================================================= */

function generateID() {

    return (
        Date.now().toString(36) +
        Math.random()
            .toString(36)
            .substring(2, 10)
    );
}

/* =========================================================
   PUBLIC API
   These functions are intentionally available globally.
   This makes them usable by index.html later.
   ========================================================= */

window.AgasobanuyeMovies = {

    getMovies: async function () {
        return await getAllFromStore("movies");
    },

    getCategories: async function () {
        return await getAllFromStore("categories");
    },

    getInterpreters: async function () {
        return await getAllFromStore("interpreters");
    },

    getUsers: async function () {
        return await getAllFromStore("users");
    },

    getRatings: async function () {
        return await getAllFromStore("ratings");
    },

    deleteMovie: removeMovie,

    databaseName: DB_NAME
};

/* =========================================================
   LOAD EVERYTHING
   ========================================================= */

async function loadEverything() {

    try {

        await loadCategories();

        await loadInterpreters();

        await loadMovies();

        await loadUsers();

        await loadRatings();

        await loadDashboard();

    } catch (error) {

        console.error(
            "Loading error:",
            error
        );
    }
}

/* =========================================================
   START ADMIN
   ========================================================= */

async function startAdmin() {

    try {

        await openDatabase();

        setupLogin();

        setupLogout();

        setupNavigation();

        setupPosterPreview();

        setupVideoPreview();

        setupCategoryForm();

        setupInterpreterForm();

        setupMovieType();

        setupEpisodes();

        setupMovieForm();

        setupClearMovieButton();

        if (checkLogin()) {
            await loadEverything();
        }

        console.log(
            "AGASOBANUYE MOVIES admin.js loaded successfully."
        );

    } catch (error) {

        console.error(
            "Admin initialization failed:",
            error
        );

        alert(
            "Admin system ntishoboye gutangira. Reba Console."
        );
    }
}

/* =========================================================
   START WHEN PAGE IS READY
   ========================================================= */

if (
    document.readyState === "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        startAdmin
    );

} else {

    startAdmin();
}
```

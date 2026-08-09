"use strict";

/* =========================================================
   AGASOBANUYE MOVIES - PUBLIC INDEX
   Plays videos uploaded from admin.html directly on index
========================================================= */

const MOVIES_KEY = "agasobanuye_movies";

const DB_NAME = "AgasobanuyeMoviesDB";
const DB_VERSION = 1;

const VIDEO_STORE = "videos";
const POSTER_STORE = "posters";


/* =========================================================
   STORAGE
========================================================= */

function getMovies() {

    try {

        return JSON.parse(
            localStorage.getItem(MOVIES_KEY)
        ) || [];

    } catch (error) {

        console.error(error);

        return [];

    }

}


/* =========================================================
   INDEXED DB
========================================================= */

function openMovieDatabase() {

    return new Promise((resolve, reject) => {

        const request =
            indexedDB.open(
                DB_NAME,
                DB_VERSION
            );


        request.onupgradeneeded = function(event) {

            const db =
                event.target.result;


            if (
                !db.objectStoreNames.contains(
                    VIDEO_STORE
                )
            ) {

                db.createObjectStore(
                    VIDEO_STORE
                );

            }


            if (
                !db.objectStoreNames.contains(
                    POSTER_STORE
                )
            ) {

                db.createObjectStore(
                    POSTER_STORE
                );

            }

        };


        request.onsuccess = function(event) {

            resolve(
                event.target.result
            );

        };


        request.onerror = function(event) {

            reject(
                event.target.error
            );

        };

    });

}


function getStoredVideo(id) {

    return openMovieDatabase()
        .then(db => {

            return new Promise(
                (resolve, reject) => {

                    const transaction =
                        db.transaction(
                            VIDEO_STORE,
                            "readonly"
                        );


                    const store =
                        transaction.objectStore(
                            VIDEO_STORE
                        );


                    const request =
                        store.get(
                            String(id)
                        );


                    request.onsuccess =
                        function() {

                            resolve(
                                request.result ||
                                null
                            );

                        };


                    request.onerror =
                        function(event) {

                            reject(
                                event.target.error
                            );

                        };

                }
            );

        });

}


function getStoredPoster(id) {

    return openMovieDatabase()
        .then(db => {

            return new Promise(
                (resolve, reject) => {

                    const transaction =
                        db.transaction(
                            POSTER_STORE,
                            "readonly"
                        );


                    const store =
                        transaction.objectStore(
                            POSTER_STORE
                        );


                    const request =
                        store.get(
                            String(id)
                        );


                    request.onsuccess =
                        function() {

                            resolve(
                                request.result ||
                                null
                            );

                        };


                    request.onerror =
                        function(event) {

                            reject(
                                event.target.error
                            );

                        };

                }
            );

        });

}


/* =========================================================
   HTML ESCAPE
========================================================= */

function escapeHTML(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


/* =========================================================
   PLAYBACK MODAL
========================================================= */

function createPlayerModal() {

    let modal =
        document.getElementById(
            "agasobanuyePlayerModal"
        );


    if (modal) {

        return modal;

    }


    modal =
        document.createElement(
            "div"
        );


    modal.id =
        "agasobanuyePlayerModal";


    modal.innerHTML = `

        <div class="agasobanuye-player-overlay">

            <div class="agasobanuye-player-box">

                <button
                    type="button"
                    id="agasobanuyeClosePlayer"
                    class="agasobanuye-close-player">

                    ✕

                </button>


                <h2
                    id="agasobanuyePlayerTitle">
                </h2>


                <video
                    id="agasobanuyeVideo"
                    controls
                    playsinline
                    preload="metadata">

                </video>


                <div
                    id="agasobanuyeEpisodeArea">
                </div>

            </div>

        </div>

    `;


    document.body.appendChild(
        modal
    );


    const style =
        document.createElement(
            "style"
        );


    style.textContent = `

        #agasobanuyePlayerModal {

            position: fixed;
            inset: 0;
            z-index: 999999;
            display: none;

        }


        .agasobanuye-player-overlay {

            position: absolute;
            inset: 0;

            background:
                rgba(0,0,0,.88);

            display: flex;

            align-items: center;
            justify-content: center;

            padding: 20px;

        }


        .agasobanuye-player-box {

            position: relative;

            width: min(
                1000px,
                96vw
            );

            max-height: 95vh;

            overflow: auto;

            background: #111;

            border:
                1px solid
                #333;

            border-radius: 12px;

            padding: 20px;

            box-shadow:
                0 20px 80px
                rgba(0,0,0,.7);

        }


        .agasobanuye-player-box h2 {

            color: white;

            margin:
                0 55px 15px 0;

        }


        #agasobanuyeVideo {

            display: block;

            width: 100%;

            max-height: 70vh;

            background: #000;

            border-radius: 8px;

        }


        .agasobanuye-close-player {

            position: absolute;

            right: 15px;
            top: 15px;

            width: 40px;
            height: 40px;

            border: 0;

            border-radius: 50%;

            background: #d00000;

            color: white;

            font-size: 20px;

            cursor: pointer;

        }


        .agasobanuye-episodes {

            display: flex;

            flex-wrap: wrap;

            gap: 8px;

            margin-top: 15px;

        }


        .agasobanuye-episode {

            border: 1px solid #444;

            background: #222;

            color: white;

            padding: 9px 13px;

            border-radius: 6px;

            cursor: pointer;

        }


        .agasobanuye-episode.active {

            background: #d00000;

            border-color: #d00000;

        }

    `;


    document.head.appendChild(
        style
    );


    document
        .getElementById(
            "agasobanuyeClosePlayer"
        )
        .addEventListener(
            "click",
            closePlayer
        );


    modal
        .querySelector(
            ".agasobanuye-player-overlay"
        )
        .addEventListener(
            "click",
            function(event) {

                if (
                    event.target ===
                    this
                ) {

                    closePlayer();

                }

            }
        );


    return modal;

}


/* =========================================================
   CLOSE PLAYER
========================================================= */

function closePlayer() {

    const modal =
        document.getElementById(
            "agasobanuyePlayerModal"
        );


    const video =
        document.getElementById(
            "agasobanuyeVideo"
        );


    if (video) {

        video.pause();

        video.removeAttribute(
            "src"
        );

        video.load();

    }


    if (modal) {

        modal.style.display =
            "none";

    }

}


/* =========================================================
   PLAY MOVIE
========================================================= */

async function playMovie(
    movie
) {

    const modal =
        createPlayerModal();


    const title =
        document.getElementById(
            "agasobanuyePlayerTitle"
        );


    const video =
        document.getElementById(
            "agasobanuyeVideo"
        );


    const episodeArea =
        document.getElementById(
            "agasobanuyeEpisodeArea"
        );


    title.textContent =
        movie.title;


    modal.style.display =
        "block";


    episodeArea.innerHTML =
        "";


    /* ================================================
       SERIES
    ================================================= */

    if (
        movie.type === "series" &&
        Array.isArray(movie.episodes) &&
        movie.episodes.length > 0
    ) {

        const episodeBox =
            document.createElement(
                "div"
            );


        episodeBox.className =
            "agasobanuye-episodes";


        /*
          Sort episodes ascending.
          Episode 1 comes first.
        */

        const episodes =
            [...movie.episodes]
            .sort(
                (a,b) =>
                    Number(a.number) -
                    Number(b.number)
            );


        episodes.forEach(
            (episode, index) => {

                const button =
                    document.createElement(
                        "button"
                    );


                button.type =
                    "button";


                button.className =
                    "agasobanuye-episode";


                button.textContent =
                    "Episode " +
                    episode.number;


                button.addEventListener(
                    "click",
                    async function() {

                        await playVideoId(
                            episode.videoId,
                            video
                        );


                        document
                            .querySelectorAll(
                                ".agasobanuye-episode"
                            )
                            .forEach(
                                item =>
                                    item.classList.remove(
                                        "active"
                                    )
                            );


                        button.classList.add(
                            "active"
                        );

                    }
                );


                episodeBox.appendChild(
                    button
                );


                /*
                  Episode 1 automatically
                  plays first.
                */

                if (index === 0) {

                    button.classList.add(
                        "active"
                    );

                }

            }
        );


        episodeArea.appendChild(
            episodeBox
        );


        /*
          Play first episode.
        */

        await playVideoId(
            episodes[0].videoId,
            video
        );


        return;

    }


    /* ================================================
       NORMAL MOVIE
    ================================================= */

    await playVideoId(
        movie.videoId,
        video
    );

}


/* =========================================================
   PLAY VIDEO FROM INDEXED DB
========================================================= */

async function playVideoId(
    videoId,
    videoElement
) {

    try {

        const file =
            await getStoredVideo(
                videoId
            );


        if (!file) {

            alert(
                "Video ntibonetse muri storage. Ongera uyishyire kuri Admin."
            );

            return;

        }


        const videoURL =
            URL.createObjectURL(
                file
            );


        videoElement.pause();


        videoElement.src =
            videoURL;


        videoElement.load();


        try {

            await videoElement.play();

        }

        catch(error) {

            /*
              Some browsers block autoplay.
              The controls remain available.
            */

            console.log(
                "Autoplay blocked. Press play.",
                error
            );

        }

    }

    catch(error) {

        console.error(
            "Video playback error:",
            error
        );


        alert(
            "Habaye ikibazo mu gufungura video."
        );

    }

}


/* =========================================================
   FIND MOVIE BY ID
========================================================= */

function findMovieById(
    id
) {

    const movies =
        getMovies();


    return movies.find(
        movie =>
            String(movie.id) ===
            String(id)
    );

}


/* =========================================================
   INTERCEPT EXISTING WATCH LINKS
========================================================= */

function setupMovieLinks() {

    const links =
        document.querySelectorAll(
            'a[href*="watch.html?id="]'
        );


    links.forEach(
        link => {

            link.addEventListener(
                "click",
                async function(event) {

                    const href =
                        link.getAttribute(
                            "href"
                        );


                    if (!href) {

                        return;

                    }


                    const match =
                        href.match(
                            /watch\.html\?id=([^&]+)/i
                        );


                    if (!match) {

                        return;

                    }


                    const id =
                        decodeURIComponent(
                            match[1]
                        );


                    const movie =
                        findMovieById(
                            id
                        );


                    /*
                      Only intercept dynamically
                      uploaded movies.
                    */

                    if (!movie) {

                        return;

                    }


                    event.preventDefault();

                    event.stopPropagation();


                    await playMovie(
                        movie
                    );

                }
            );

        }
    );

}


/* =========================================================
   CREATE UPLOADED MOVIE CARDS
========================================================= */

async function addUploadedMoviesToIndex() {

    const movies =
        getMovies();


    if (!movies.length) {

        return;

    }


    /*
      Find existing movie sections.
    */

    let movieGrid =
        document.querySelector(
            "#movies .movies-grid"
        );


    let seriesGrid =
        document.querySelector(
            "#series .movies-grid"
        );


    /*
      If the grids don't exist,
      don't destroy the existing design.
    */

    if (
        !movieGrid &&
        !seriesGrid
    ) {

        console.warn(
            "Movie grids not found."
        );

        return;

    }


    /*
      Newest first.
    */

    const sortedMovies =
        [...movies].sort(
            (a,b) =>
                Number(
                    b.createdAt
                ) -
                Number(
                    a.createdAt
                )
        );


    for (
        const movie of
        sortedMovies
    ) {

        const grid =
            movie.type === "series"
                ? seriesGrid
                : movieGrid;


        if (!grid) {

            continue;

        }


        /*
          Avoid duplicate cards.
        */

        if (
            document.querySelector(
                `[data-admin-movie-id="${movie.id}"]`
            )
        ) {

            continue;

        }


        const card =
            document.createElement(
                "article"
            );


        card.className =
            "movie-card";


        card.dataset.adminMovieId =
            movie.id;


        const thumb =
            document.createElement(
                "a"
            );


        thumb.href =
            "watch.html?id=" +
            encodeURIComponent(
                movie.id
            );


        thumb.className =
            "movie-thumb";


        thumb.addEventListener(
            "click",
            async function(event) {

                event.preventDefault();

                await playMovie(
                    movie
                );

            }
        );


        /*
          Poster
        */

        const poster =
            document.createElement(
                "img"
            );


        poster.alt =
            movie.title;


        poster.loading =
            "lazy";


        try {

            const posterFile =
                await getStoredPoster(
                    movie.posterId
                );


            if (posterFile) {

                poster.src =
                    URL.createObjectURL(
                        posterFile
                    );

            }

        }

        catch(error) {

            console.error(
                error
            );

        }


        thumb.appendChild(
            poster
        );


        /*
          Badge
        */

        const badge =
            document.createElement(
                "span"
            );


        badge.className =
            "movie-badge";


        badge.textContent =
            movie.type === "series"
                ? "SERIES"
                : "HD";


        thumb.appendChild(
            badge
        );


        /*
          Overlay
        */

        const overlay =
            document.createElement(
                "span"
            );


        overlay.className =
            "movie-overlay";


        overlay.innerHTML = `

            <span class="play-btn">
                ▶
            </span>

        `;


        thumb.appendChild(
            overlay
        );


        card.appendChild(
            thumb
        );


        /*
          Information
        */

        const info =
            document.createElement(
                "div"
            );


        info.className =
            "movie-info";


        const heading =
            document.createElement(
                "h3"
            );


        heading.className =
            "movie-title";


        heading.textContent =
            movie.title;


        info.appendChild(
            heading
        );


        const meta =
            document.createElement(
                "div"
            );


        meta.className =
            "movie-meta";


        meta.innerHTML = `

            <span>
                ${escapeHTML(
                    movie.year || ""
                )}
                •
                ${escapeHTML(
                    movie.category || ""
                )}
            </span>

            <span class="star">
                ★
                ${escapeHTML(
                    movie.rating || 0
                )}
            </span>

        `;


        info.appendChild(
            meta
        );


        const interpreter =
            document.createElement(
                "p"
            );


        interpreter.className =
            "interpreter-text";


        interpreter.innerHTML = `

            Agasobanuye:
            <strong>
                ${escapeHTML(
                    movie.interpreter || ""
                )}
            </strong>

        `;


        info.appendChild(
            interpreter
        );


        card.appendChild(
            info
        );


        /*
          Put newest uploads at top.
        */

        grid.prepend(
            card
        );

    }

}


/* =========================================================
   SEARCH / EXISTING PAGE
========================================================= */

function setupSearch() {

    const searchForm =
        document.querySelector(
            ".search-box"
        );


    if (!searchForm) {

        return;

    }


    searchForm.addEventListener(
        "submit",
        function(event) {

            const input =
                searchForm.querySelector(
                    "input[name='q']"
                );


            if (!input) {

                return;

            }


            const query =
                input.value
                    .trim()
                    .toLowerCase();


            if (!query) {

                return;

            }


            /*
              Search uploaded movies first.
            */

            const movies =
                getMovies();


            const found =
                movies.filter(
                    movie =>
                        String(
                            movie.title
                        )
                        .toLowerCase()
                        .includes(query)
                );


            /*
              If uploaded movie exists,
              play it directly.
            */

            if (
                found.length > 0
            ) {

                event.preventDefault();


                playMovie(
                    found[0]
                );

            }

        }
    );

}


/* =========================================================
   MENU
========================================================= */

function setupMenu() {

    const menuToggle =
        document.getElementById(
            "menuToggle"
        );


    const navLinks =
        document.getElementById(
            "navLinks"
        );


    if (
        menuToggle &&
        navLinks
    ) {

        menuToggle.addEventListener(
            "click",
            function() {

                navLinks.classList.toggle(
                    "active"
                );

            }
        );

    }

}


/* =========================================================
   CATEGORY BUTTONS
========================================================= */

function setupCategories() {

    const buttons =
        document.querySelectorAll(
            ".cat-btn"
        );


    buttons.forEach(
        button => {

            button.addEventListener(
                "click",
                function() {

                    buttons.forEach(
                        item =>
                            item.classList.remove(
                                "active"
                            )
                    );


                    button.classList.add(
                        "active"
                    );


                    const category =
                        button.textContent
                            .trim()
                            .toLowerCase();


                    const cards =
                        document.querySelectorAll(
                            ".movie-card"
                        );


                    cards.forEach(
                        card => {

                            if (
                                category ===
                                "byose"
                            ) {

                                card.style.display =
                                    "";

                                return;

                            }


                            const text =
                                card.textContent
                                    .toLowerCase();


                            card.style.display =
                                text.includes(
                                    category
                                )
                                ? ""
                                : "none";

                        }
                    );

                }
            );

        }
    );

}


/* =========================================================
   START
========================================================= */

async function startPublicSite() {

    setupMenu();

    setupSearch();

    setupCategories();

    setupMovieLinks();

    await addUploadedMoviesToIndex();

}


/*
  Wait until index.html has loaded.
*/

if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        startPublicSite
    );

}
else {

    startPublicSite();

}
$(document).ready(function () {

    // TMDB API settings
    let TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJhYjFiYTk1YzIwN2IyODVjYzUwMThjMTFiMDU2MjBiNiIsIm5iZiI6MTc5NDYxMzI2My4xOTIsInN1YiI6IjZhZjdhMDBmN2I0YmY1OGNhMDMyN2EyZiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.e0My77J-OS40JAe-MxOjy591tESkXuP-IlZkCXmPF6M";
    const API = "https://api.themoviedb.org/3";
    const IMAGE = "https://image.tmdb.org/t/p/w500";

    let page = 1;
    let totalPages = 5;
    let query = "";
    let genrePage = 1;
    let genreTotalPages = 1;


    // api request function
    function api(endpoint, data = {}) {
        return $.ajax({
            url: API + endpoint,
            method: "GET",
            data: data,
            headers: {
                Authorization: "Bearer " + TOKEN
            },
            dataType: "json"
        });
    }

    // Load available movie genres
    function loadGenres() {

        api("/genre/movie/list").done(function (data) {

            $("#genreSelect").empty();
            $("#genreSelect").append(
                '<option value="">Select a Genre</option>'
            );

            data.genres.forEach(function (genre) {

                $("#genreSelect").append(`
                    <option value="${genre.id}">
                        ${genre.name}
                    </option>
                `);

            });

        }).fail(function () {
            $("#genreStatus").text("Unable to load genres.");
        });
    }
    // Search movies by genre
    function searchByGenre(p = 1) {

        let genre = $("#genreSelect").val();

        if (!genre) {
            $("#genreStatus").text("Please select a genre.");
            return;
        }

        genrePage = p;

        $("#genreStatus").text("Loading movies...");
        $("#genreResults").empty();

        api("/discover/movie", {
            with_genres: genre,
            sort_by: "popularity.desc",
            page: genrePage
        }).done(function (data) {

            displayMovies(data.results, "#genreResults");

            genreTotalPages = Math.min(data.total_pages, 5);

            $("#genreStatus").text(
                data.results.length ? "" : "No movies found."
            );

            $("#genrePageNumber").text(
                "Page " + genrePage + " of " + genreTotalPages
            );

            $("#genrePrev").prop("disabled", genrePage <= 1);
            $("#genreNext").prop(
                "disabled",
                genrePage >= genreTotalPages
            );

        }).fail(function () {
            $("#genreStatus").text("Genre search failed.");
        });
    }
    // display movie cards
    function displayMovies(movies, target) {
        displayedMovies = movies || []; //added for click handler
        $(target).empty();

        movies.forEach(function (movie) {
            let poster = movie.poster_path
                ? IMAGE + movie.poster_path
                : "";

            $(target).append(`
                <div class="movie-card">
                    ${poster
                        ? `<img src="${poster}" alt="Poster for ${movie.title}">`
                        : `<div class="no-poster">No Poster</div>`
                    }

                    <h3>${movie.title}</h3>
                    <p>Release: ${movie.release_date || "N/A"}</p>
                    <p>Rating: ${movie.vote_average?.toFixed(1) || "N/A"}</p>

                    <button class="detailsButton" data-id="${movie.id}">
                        Details
                    </button>
                </div>
            `);
        });
    }

    // load popular movies
    function loadPopular() {
        if (!TOKEN) {
            $("#popular").html("<p>Save a valid TMDB read access token to load movies.</p>");
            return;
        }

        api("/movie/popular").done(function (data) {
            displayMovies(data.results, "#popular");
        }).fail(function (xhr) {
            let message = xhr.status === 401
                ? "TMDB rejected the access token. Save a valid read access token."
                : "Unable to load popular movies.";
            $("#popular").html("<p>" + message + "</p>");
        });
    }

    // search movies
    function searchMovies(p = 1) {
        if (!TOKEN) {
            $("#searchStatus").text("Save a valid TMDB read access token first.");
            return;
        }

        page = p;
        
        $("#prevPage").prop( "disabled", false );
        $("#nextPage").prop( "disabled", false ); //code found here: https://learn.jquery.com/using-jquery-core/faq/how-do-i-disable-enable-a-form-element/
        $("#searchresults").show();
        $("#searchStatus").text("Loading results...");
        $("#results").empty();

        // TMDB returns 20 movies per API page
        let apiPage = Math.ceil(page / 2);

        api("/search/movie", {
            query: query,
            page: apiPage
        }).done(function (data) {

            totalPages = Math.min(Math.ceil(data.total_results / 10), 5);

            // select 10 movies p page
            let start = page % 2 === 1 ? 0 : 10;
            let pageMovies = data.results.slice(start, start + 10);

            displayMovies(pageMovies, "#results");

            $("#searchStatus").text(
                pageMovies.length ? "" : "No movies found."
            );

            $("#pageNumber").text("Page " + page + " of " + totalPages);

            $("#prevPage").prop("disabled", page <= 1);
            $("#nextPage").prop("disabled", page >= totalPages);

        }).fail(function () {
            $("#searchStatus").text("Search failed. Please try again.");
        });
    }

    // search form
    $("#search").on("submit", function (e) {
        e.preventDefault();

        query = $("#searchInput").val().trim();

        if (query !== "") {
            searchMovies(1);
        } else {
            $("#searchStatus").text("Enter a movie title.");
        }
    });

    // prev page
    $("#prevPage").on("click", function () {
        if (page > 1) {
            searchMovies(page - 1);
        }
    });

    // next page
    $("#nextPage").on("click", function () {
        if (page < totalPages) {
            searchMovies(page + 1);
        }
    });

    $("#saveToken").on("click", function () {
        TOKEN = $("#tmdbToken").val().trim();

        if (!TOKEN) {
            $("#status").text("Enter a TMDB read access token.");
            return;
        }

        localStorage.setItem("tmdbReadAccessToken", TOKEN);
        $("#status").text("TMDB token saved.");
        loadPopular();
    });

    // load movie details
    $("#popular, #toprated, #results, #genreResults").on("click", ".detailsButton", function () {
        let id = $(this).data("id");

        $("#pagination").show(); //hidden pagination before search, show after click so page doesn't  break
        $("#details").show(); 
        $("#detail").html("<p>Loading details...</p>");

        api("/movie/" + id, {
            append_to_response: "credits"
        }).done(function (movie) {

            let cast = movie.credits.cast.slice(0, 10);

            $("#detail").html(`
                <button id="addWatchlistBtn" data-id="${movie.id}" type="button">Add to Watchlist</button>
                <img class="detail-poster"
                     src="${movie.poster_path ? IMAGE + movie.poster_path : ""}"
                     alt="Poster for ${movie.title}">

                <h3>${movie.title}</h3>

                <p><strong>Release Date:</strong> ${movie.release_date || "N/A"}</p>
                <p><strong>Rating:</strong> ${movie.vote_average?.toFixed(1) || "N/A"}/10</p>
                <p><strong>Runtime:</strong> ${movie.runtime || "N/A"} minutes</p>

                <h3>Overview</h3>
                <p>${movie.overview || "No overview available."}</p>

                <h3>Cast</h3>
                <ul>
                    ${cast.map(actor =>
                        `<li>${actor.name} as ${actor.character}</li>`
                    ).join("")}
                </ul>
            `);

            $("#details")[0].scrollIntoView({
                behavior: "smooth"
            });

        }).fail(function () {
            $("#detail").html("<p>Unable to load movie details.</p>");
        });
    });

    //watchlist functionality using localStorage to save movies to watchlist and display them on the watchlist page
    var watchlist = JSON.parse(localStorage.getItem("watchlist")) || [];
    var displayedMovies = [];

    $(document).on("click", "#addWatchlistBtn", function () { 
        const movieId = Number($(this).data("id"));

        const selectedMovie = displayedMovies.find(function (movie) {
            return movie.id == movieId; 
        });
        
        if (selectedMovie) { 
            const alreadySaved = watchlist.find(function (movie) {
                return movie.id === selectedMovie.id; 
            }); 
            if (!alreadySaved) { 
                watchlist.push(selectedMovie); 
            }

        // Save the updated watchlist to localStorage
        if (!alreadySaved) {
            $("#status").text("Movie is already in your watchlist.");
        } else {
                watchlist.push(selectedMovie);
                localStorage.setItem("watchlist", JSON.stringify(watchlist));
                $("#status").text("Movie added to watchlist.");
            }
        } 
    }); 

    // Remove movie from watchlist click handler
    $(document).on("click", ".removeButton", function () {
        const movieId = Number($(this).data("id"));

        watchlist = watchlist.filter(function (movie) {
            return movie.id !== movieId;
        });

        localStorage.setItem("watchlist", JSON.stringify(watchlist));

        renderWatchlist();

        $("#status").text("Movie removed from watchlist.");
    });

    // Genre search button
    $("#genreSearchButton").on("click", function () {
        searchByGenre(1);
    });

    // Previous genre page
    $("#genrePrev").on("click", function () {
        if (genrePage > 1) {
            searchByGenre(genrePage - 1);
        }
    });

    // Next genre page
    $("#genreNext").on("click", function () {
        if (genrePage < genreTotalPages) {
            searchByGenre(genrePage + 1);
        }
    });

    // Initial page load
    $("#tmdbToken").val(TOKEN);
    loadPopular();
    loadGenres();

    function renderWatchlist() { 
        var templateData = watchlist.map(function (movie) { 
            return {
                id: movie.id, 
                title: movie.title || "Title unavailable",
                poster: movie.poster_path ? IMAGE + movie.poster_path : "",
                release: movie.release_date || "N/A" 
            }; 
        });

        var template = $("#watchlist-template").html(); 
        var html = Mustache.render(template, { movies: templateData });
        $("#watch").html(html); 
    } 

//added to toggle between popular movies, watchlist, and search results
    $("#res").on("click", function () { 
        $("#popularmovies").hide(); 
        $("#searchresults").show();
        $("#genreSearch").prop("hidden", true);
        $("#watchlist").hide()
    }); 

    $("#collection").on("click", function () { 
        $("#popularmovies").show(); 
        $("#searchresults").hide();
        $("#watchlist").hide() 
        $("#genreSearch").prop("hidden", true);
    }); 

    $("#wl").on("click", function () { 
        $("#popularmovies").hide(); 
        $("#searchresults").hide();
        $("#watchlist").show();
        $("#genreSearch").prop("hidden", true);
        renderWatchlist(); // needed since .done(function(data)) structure used in m4 was not compatible here. troubleshooting done w/ gemini. 
    });     
    //toggles for genre search
    $("#genreNav").on("click", function () {
        $("#popularmovies").hide();
        $("#searchresults").hide();
        $("#genreSearch").prop("hidden", false);
        $("#watchlist").hide();
    });
});

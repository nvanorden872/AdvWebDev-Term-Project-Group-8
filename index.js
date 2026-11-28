$(document).ready(function () { //taken from class example

  const bearerToken = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJhYjFiYTk1YzIwN2IyODVjYzUwMThjMTFiMDU2MjBiNiIsIm5iZiI6MTc5NDYxMzI2My4xOTIsInN1YiI6IjZhZjdhMDBmN2I0YmY1OGNhMDMyN2EyZiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.e0My77J-OS40JAe-MxOjy591tESkXuP-IlZkCXmPF6M";
  const imageBase = "https://image.tmdb.org/t/p/w500";

  let currentQuery = "";
  let currentPage = 1;

  function tmdbRequest(url, onSuccess, onError) {
    $.ajax({
      url: url,
      method: "GET",
      headers: {
        Authorization: "Bearer " + bearerToken,
        accept: "application/json"
      },
      success: onSuccess,
      error: onError
    });
  }
});

const rideId = new URLSearchParams(location.search).get("id");
location.replace(rideId ? `trip-detail.html?id=${encodeURIComponent(rideId)}` : "find-ride.html");

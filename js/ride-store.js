/* Shared browser storage for driver rides and passenger bookings. */
window.SoRideStore = (() => {
  const key = "soride.driver.v1";
  const passengerKey = "soride.passenger.v1";
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  function read() {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (!data) return { vehicles: [], rides: [], requests: [] };
    if (!["vehicles", "rides", "requests"].every(k => Array.isArray(data[k]))) throw new Error("Saved ride data could not be read.");
    return data;
  }
  function passengerId() {
    return window.SoRideAuth?.user?.id || "guest";
  }
  function available(ride, data = read()) {
    return Math.max(0, Number(ride.seats) - data.requests.filter(r => r.rideId === ride.id && r.status === "accepted").reduce((n, r) => n + Number(r.seats), 0));
  }
  function isOpen(ride) {
    const now = new Date();
    return ride.status === "published" && new Date(`${ride.date}T${ride.time}`) > now && new Date(ride.deadline) > now;
  }
  function view(ride, data) {
    const car = data.vehicles.find(v => v.id === ride.vehicle) || ride.vehicleSnapshot || {};
    return { id: ride.id, driver_name: ride.driverName || "Driver", driver_id: ride.driverId || "Not provided", vehicle: [car.brand, car.model].filter(Boolean).join(" ") || "Vehicle unavailable", vehicle_color: car.color || "", plate_number: car.plate || "", pickup_location: ride.pickup, pickup_detail: ride.pickup, destination: "SIIT Bangkadi Campus", trip_date: ride.date, departure_time: ride.time, estimated_arrival: "Not provided", booking_deadline: ride.deadline.replace("T", " "), available_seats: available(ride, data), price: Number(ride.price) };
  }
  function rides({ includeFull = false } = {}) {
    const data = read();
    return data.rides.filter(r => isOpen(r) && (includeFull || available(r, data) > 0)).map(r => view(r, data));
  }
  function bookings() {
    const data = read();
    return data.requests.filter(r => r.passengerId === passengerId()).map(request => {
      const ride = data.rides.find(r => r.id === request.rideId);
      if (!ride) return null;
      const status = ride.status === "cancelled" ? "Cancelled" : ({pending:"Pending", accepted:"Confirmed", rejected:"Rejected", cancelled:"Cancelled"}[request.status] || "Cancelled");
      return { ...view(ride, data), booking_id: request.id, trip_id: ride.id, seat_count: request.seats, status };
    }).filter(Boolean).reverse();
  }
  function request(rideId, name, seats) {
    if (!window.SoRideAuth?.user?.phone) throw new Error("Sign in and complete your phone number before booking.");
    const data = read();
    const ride = data.rides.find(r => r.id === rideId);
    if (!ride || !isOpen(ride)) throw new Error("This ride is no longer open for requests.");
    name = String(SoRideAuth.user?.fullName || name).trim();
    seats = Number(seats);
    if (!name || name.length > 100) throw new Error("Enter your name (up to 100 characters).");
    if (!Number.isInteger(seats) || seats < 1 || seats > available(ride, data)) throw new Error("There are not enough available seats.");
    const id = passengerId();
    if (data.requests.some(r => r.rideId === rideId && r.passengerId === id && ["pending", "accepted"].includes(r.status))) throw new Error("You already have a request for this ride. Check My Bookings.");
    const entry = { id: crypto.randomUUID(), rideId, passengerId: id, name, seats, status: "pending" };
    data.requests.push(entry);
    localStorage.setItem(key, JSON.stringify(data));
    return entry;
  }
  return { key, read, available, rides, bookings, request, escape };
})();

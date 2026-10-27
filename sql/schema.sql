CREATE DATABASE IF NOT EXISTS SoRide_carpool;
USE SoRide_carpool;
-- Import into an empty database.
CREATE TABLE Student (
 student_id BIGINT(10) PRIMARY KEY,
 google_id VARCHAR(255) NOT NULL UNIQUE,
 email VARCHAR(255) NOT NULL UNIQUE,
 first_name VARCHAR(100) NOT NULL DEFAULT '',
 last_name VARCHAR(100) NOT NULL DEFAULT '',
 picture_url TEXT,
 phone VARCHAR(20)
);
CREATE TABLE Passenger (
 passenger_id INT AUTO_INCREMENT PRIMARY KEY,
 student_id BIGINT(10) NOT NULL UNIQUE,
 passenger_status ENUM('active','restricted') NOT NULL DEFAULT 'active',
 FOREIGN KEY (student_id) REFERENCES Student(student_id)
);
CREATE TABLE Driver (
 driver_id BIGINT AUTO_INCREMENT PRIMARY KEY,
 student_id BIGINT(10) NOT NULL UNIQUE,
 license_no VARCHAR(50) NOT NULL,
 driver_status ENUM('pending','approved','suspended') NOT NULL DEFAULT 'pending',
 payment_qr_url VARCHAR(500),
 FOREIGN KEY (student_id) REFERENCES Student(student_id)
);
CREATE TABLE Vehicle (
 vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
 driver_id BIGINT NOT NULL,
 plate_number VARCHAR(20) NOT NULL UNIQUE,
 model VARCHAR(100) NOT NULL,
 seat_capacity INT NOT NULL,
 CONSTRAINT chk_vehicle_seats CHECK (seat_capacity BETWEEN 1 AND 6),
 FOREIGN KEY (driver_id) REFERENCES Driver(driver_id)
);
CREATE TABLE Ride (
 ride_id INT AUTO_INCREMENT PRIMARY KEY,
 driver_id BIGINT NOT NULL,
 vehicle_id INT NOT NULL,
 pick_up_location VARCHAR(150) NOT NULL,
 destination VARCHAR(150) NOT NULL,
 departure_time DATETIME NOT NULL,
 available_seats INT NOT NULL,
 ride_status ENUM('open','cancelled','completed') NOT NULL DEFAULT 'open',
 FOREIGN KEY (driver_id) REFERENCES Driver(driver_id),
 FOREIGN KEY (vehicle_id) REFERENCES Vehicle(vehicle_id),
 INDEX idx_ride_departure (ride_status, departure_time)
);
CREATE TABLE Booking (
 booking_id INT AUTO_INCREMENT PRIMARY KEY,
 passenger_id INT NOT NULL,
 ride_id INT NOT NULL,
 booking_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 booking_status ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
 remaining_seats INT NOT NULL,
 FOREIGN KEY (passenger_id) REFERENCES Passenger(passenger_id),
 FOREIGN KEY (ride_id) REFERENCES Ride(ride_id),
 INDEX idx_booking_ride (ride_id),
 INDEX idx_booking_passenger (passenger_id)
);
CREATE TABLE Payment (
 payment_id INT AUTO_INCREMENT PRIMARY KEY,
 booking_id INT NOT NULL UNIQUE,
 qr_code_url TEXT,
 payment_status ENUM('pending','paid') NOT NULL DEFAULT 'pending',
 FOREIGN KEY (booking_id) REFERENCES Booking(booking_id)
);
CREATE TABLE `Admin` (
  admin_id BIGINT NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(100) NOT NULL DEFAULT '',
  last_name VARCHAR(100) NOT NULL DEFAULT '',
  PRIMARY KEY (`admin_id`)
);

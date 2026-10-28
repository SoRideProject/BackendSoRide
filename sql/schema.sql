CREATE DATABASE IF NOT EXISTS SoRide_carpool;
USE SoRide_carpool;

-- Run only when this database contains none of these tables.
-- This script does not update existing tables.

CREATE TABLE Student (
    student_id BIGINT(10) PRIMARY KEY,
    google_id VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL DEFAULT '',
    last_name VARCHAR(100) NOT NULL DEFAULT '',
    picture_url TEXT,
    phone VARCHAR(20)
) ENGINE=InnoDB;


CREATE TABLE Passenger (
    passenger_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT(10) NOT NULL UNIQUE,
    passenger_status ENUM('active', 'restricted')
        NOT NULL DEFAULT 'active',

    FOREIGN KEY (student_id)
        REFERENCES Student(student_id)
) ENGINE=InnoDB;


CREATE TABLE Driver (
    driver_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT(10) NOT NULL UNIQUE,
    license_no VARCHAR(50) NOT NULL,
    driver_status ENUM('pending', 'approved', 'suspended')
        NOT NULL DEFAULT 'pending',
    payment_qr_url VARCHAR(500),

    FOREIGN KEY (student_id)
        REFERENCES Student(student_id)
) ENGINE=InnoDB;


CREATE TABLE Vehicle (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id BIGINT NOT NULL,
    plate_number VARCHAR(20) NOT NULL UNIQUE,
    model VARCHAR(100) NOT NULL,
    color VARCHAR(45),

    -- Passenger seats only: exclude the driver's seat.
    seat_capacity INT NOT NULL,

    CONSTRAINT chk_vehicle_seats
        CHECK (seat_capacity BETWEEN 1 AND 6),

    FOREIGN KEY (driver_id)
        REFERENCES Driver(driver_id)
) ENGINE=InnoDB;


CREATE TABLE Ride (
    ride_id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id BIGINT NOT NULL,
    vehicle_id INT NOT NULL,

    pick_up_location VARCHAR(150) NOT NULL,
    destination VARCHAR(150) NOT NULL,
    departure_time DATETIME NOT NULL,

    -- Number of passenger seats originally offered for this trip.
    offered_seats INT NOT NULL,

    -- Seats left after confirmed bookings.
    -- Initially equal to offered_seats.
    available_seats INT NOT NULL,

    ride_status ENUM('open', 'cancelled', 'completed')
        NOT NULL DEFAULT 'open',

    CONSTRAINT chk_ride_pickup
        CHECK (
            pick_up_location IN (
                '2B casa',
                'Kave',
                'Dcondo',
                'Modiz',
                'Rangsit Campus',
                'BKD Campus'            )
        ),

    CONSTRAINT chk_ride_destination
        CHECK (
            destination IN (
                'Rangsit Campus',
                'BKD Campus'
            )
        ),

    CONSTRAINT chk_ride_offered_seats
        CHECK (offered_seats BETWEEN 1 AND 6),

    CONSTRAINT chk_ride_available_seats
        CHECK (
            available_seats >= 0
            AND available_seats <= offered_seats
        ),

    FOREIGN KEY (driver_id)
        REFERENCES Driver(driver_id),

    FOREIGN KEY (vehicle_id)
        REFERENCES Vehicle(vehicle_id),

    INDEX idx_ride_departure (ride_status, departure_time)
) ENGINE=InnoDB;


CREATE TABLE Booking (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    passenger_id INT NOT NULL,
    ride_id INT NOT NULL,

    booking_time TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    -- Every booking represents exactly one passenger seat.
    booking_status ENUM(
        'pending',
        'confirmed',
        'rejected',
        'cancelled',
        'expired'
    ) NOT NULL DEFAULT 'pending',

    -- One booking record per passenger per ride.
    CONSTRAINT uq_booking_passenger_ride
        UNIQUE (passenger_id, ride_id),

    FOREIGN KEY (passenger_id)
        REFERENCES Passenger(passenger_id),

    FOREIGN KEY (ride_id)
        REFERENCES Ride(ride_id),

    -- Supports the driver's list of pending requests.
    INDEX idx_booking_ride_status (ride_id, booking_status)
) ENGINE=InnoDB;


CREATE TABLE Payment (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL UNIQUE,
    qr_code_url TEXT,

    payment_status ENUM('pending', 'paid')
        NOT NULL DEFAULT 'pending',

    FOREIGN KEY (booking_id)
        REFERENCES Booking(booking_id)
) ENGINE=InnoDB;
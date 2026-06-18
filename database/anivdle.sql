CREATE DATABASE IF NOT EXISTS anivdle;

USE anivdle;

CREATE TABLE user(
    id INTEGER PRIMARY KEY AUTO_INCREMENT NOT NULL,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    streak INT DEFAULT 0,
    tries INT DEFAULT 0,
    last_played DATE DEFAULT '2000-01-01',
    has_won TINYINT(1) DEFAULT 0
);

CREATE TABLE champion (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    gender VARCHAR(50),
    resource VARCHAR(50),
    range_type VARCHAR(50),
    release_year INT,
    icon_url VARCHAR(500),
    position JSON,
    species JSON,
    region JSON
);

CREATE TABLE IF NOT EXISTS game_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    game_date DATE NOT NULL,
    tries INT NOT NULL,
    won TINYINT(1) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_daily_game (user_id, game_date)
);

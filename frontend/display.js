function display_icon(guess, row) {
    const icon = document.createElement('div');
    icon.className = 'result-box image';
    const img = document.createElement('img');
    img.src = guess.assets?.icon || guess.icon_url;
    img.alt = guess.name;
    icon.appendChild(img);
    row.appendChild(icon);
}

function display_gender(guess, results, row) {
    const gender = document.createElement('div');
    gender.className = `result-box ${results.gender ? 'correct' : 'incorrect'}`;
    gender.textContent = guess.gender;
    row.appendChild(gender);
}

function display_position(guess, results, row) {
    const position = document.createElement('div');
    position.className = `result-box ${results.position}`;
    position.textContent = Array.isArray(guess.position) ? guess.position.join(', ') : guess.position;
    row.appendChild(position);
}

function display_species(guess, results, row) {
    const species = document.createElement('div');
    species.className = `result-box ${results.species}`;
    species.textContent = guess.species.join(', ');
    row.appendChild(species);
}

function display_resource(guess, results, row) {
    const resource = document.createElement('div');
    resource.className = `result-box ${results.resource ? 'correct' : 'incorrect'}`;
    resource.textContent = guess.resource;
    row.appendChild(resource);
}

function display_range(guess, results, row) {
    const range = document.createElement('div');
    range.className = `result-box ${results.range ? 'correct' : 'incorrect'}`;
    range.textContent = guess.range_type;
    row.appendChild(range);
}

function display_region(guess, results, row) {
    const region = document.createElement('div');
    region.className = `result-box ${results.region}`;
    region.textContent = guess.region.join(', ');
    row.appendChild(region);
}

function display_year(guess, results, row) {
    const year = document.createElement('div');
    let year_class = 'incorrect';
    let arrow_icon = '';

    if (results.direction === 1) {
        year.dataset.direction = 'up';
        arrow_icon = '↑';
    } else if (results.direction === -1) {
        year.dataset.direction = 'down';
        arrow_icon = '↓';
    } else {
        year_class = 'correct';
    }
    year.className = `result-box ${year_class}`;
    year.textContent = guess.release_year;
    if (arrow_icon) {
        const arrow_span = document.createElement('span');
        arrow_span.className = `arrow-indicator ${results.direction === 1 ? 'arrow-up' : 'arrow-down'}`;
        arrow_span.textContent = ` ${arrow_icon}`;
        year.appendChild(arrow_span);
    }
    row.appendChild(year);
}

export function display_result(guess, results) {
    const results_container = document.getElementById('results-container');
    if (!results_container) return;
    const row = document.createElement('div');
    row.className = 'result-row';
    display_icon(guess, row);
    display_gender(guess, results, row);
    display_position(guess, results, row);
    display_species(guess, results, row);
    display_resource(guess, results, row);
    display_range(guess, results, row);
    display_region(guess, results, row);
    display_year(guess, results, row);
    results_container.insertBefore(row, results_container.firstChild);
}

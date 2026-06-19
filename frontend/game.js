import { display_result } from './display.js';

export const state = {
    URL: 'http://localhost:3001',
    logged: true,
    game_over: false,
    user: null,
    champions: []
};

export function set_search_disabled(elements, disabled) {
    elements.search_input.disabled = disabled;
    if (elements.search_btn) {
        elements.search_btn.disabled = disabled;
    }
    elements.search_input.placeholder = disabled ? "See you tomorrow." : "Search for a champion...";
}

export function toggle_form_ui(elements, isLogged) {
    elements.form_title.textContent = isLogged ? 'Sign In to Anivdle' : 'Register Account';
    elements.submit.textContent = isLogged ? 'Login' : 'Register';
    elements.toggle_form.textContent = isLogged ? "Create account" : "Sign In";
}

export function populate_guide_icons(elements, championsList) {
    if (!elements.guide_container) return;
    elements.guide_container.innerHTML = '';
    
    const sortedChamps = [...championsList].sort((a, b) => a.name.localeCompare(b.name));
    sortedChamps.forEach(champ => {
        const img = document.createElement('img');
        img.src = champ.assets?.icon || champ.icon_url || `img/champions/default.png`; 
        img.alt = champ.name;
        img.className = 'guide-champ-icon';
        img.title = champ.name; 
        elements.guide_container.appendChild(img);
    });
}

export function update_dropdown(elements, query) {
    elements.champion_list.innerHTML = '';
    if (!query) {
        elements.champion_list.classList.add('hidden');
        return;
    }
    
    const matches = state.champions
        .filter(champ => champ.name.toLowerCase().startsWith(query))
        .sort((a, b) => a.name.localeCompare(b.name));
    if (matches.length === 0) {
        elements.champion_list.classList.add('hidden');
        return;
    }
    elements.champion_list.classList.remove('hidden');
    matches.forEach(champ => {
        const item = document.createElement('div');
        item.className = 'dropdown-item';
        item.textContent = champ.name;
        item.addEventListener('click', () => {
            elements.search_input.value = champ.name;
            elements.champion_list.classList.add('hidden');
            elements.search_input.focus();
        });
        elements.champion_list.appendChild(item);
    });
}

export function check_state(elements) {
    const token = localStorage.getItem('token');
    if (token) {
        elements.auth_view.classList.add('hidden');
        elements.game_view.classList.remove('hidden');
        init_game(elements, token);
    } else {
        elements.game_view.classList.add('hidden');
        elements.auth_view.classList.remove('hidden');
    }
}

export async function update_social_dashboards(elements) {
    try {
        const leaderboardRes = await fetch(`${state.URL}/game/leaderboard`);
        if (leaderboardRes.ok && elements.leaderboard_body) {
            const winners = await leaderboardRes.json();
            elements.leaderboard_body.innerHTML = winners.map((w, index) => `
                <tr>
                    <td><strong>${index + 1}.</strong> ${w.username}</td>
                    <td>${w.tries}</td>
                </tr>
            `).join('') || '<tr><td colspan="2" style="text-align:center;">No winners yet today</td></tr>';
        }
        
        const shameRes = await fetch(`${state.URL}/game/shame`);
        if (shameRes.ok && elements.shame_wall) {
            const losers = await shameRes.json();
            elements.shame_wall.innerHTML = losers.map(l => `
                <span class="shame-badge">${l.username}</span>
            `).join('') || '<p style="text-align:center; color:#888;">Nobody is shameful today</p>';
        }
    } catch (err) {
        console.error("Dashboard component sync crash:", err);
    }
}

export async function init_game(elements, token) {
    try {
        await fetch(`${state.URL}/game/daily`, { headers: { Authorization: `Bearer ${token}` } });
        const userRes = await fetch(`${state.URL}/game/me`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        state.user = await userRes.json();
        
        if (state.user && state.user.has_won === 1) {
            state.game_over = true;
            set_search_disabled(elements, true);
            if (state.user.streak !== undefined) elements.streak_count.textContent = state.user.streak;
            elements.chance_count.textContent = `${5 - state.user.tries} / 5`;
            await update_social_dashboards(elements);
            return;
        }
        if (state.user && state.user.streak !== undefined) {
            elements.streak_count.textContent = state.user.streak;
        }
        if (state.user && state.user.tries !== undefined) {
            elements.chance_count.textContent = `${5 - state.user.tries} / 5`;
        }
        if (state.user && state.user.tries >= 5) {
            state.game_over = true;
            set_search_disabled(elements, true);
            await update_social_dashboards(elements);
            setTimeout(() => { alert("Skill issue"); }, 50);
            return;
        }
        
        const championRes = await fetch(`${state.URL}/game/champions`);
        state.champions = await championRes.json();
        populate_guide_icons(elements, state.champions);
        
        await fetch(`${state.URL}/game/daily`, { headers: { Authorization: `Bearer ${token}` } });
        set_search_disabled(elements, false);
        await update_social_dashboards(elements);
    } catch (err) {
        console.error("Initialization error:", err);
    }
}

export async function check_guess(elements, guess) {
    if (state.game_over) return;
    if (!guess.assets) {
        guess.assets = { icon: guess.icon_url };
    }
    const currentToken = localStorage.getItem('token');
    try {
        const resGuess = await fetch(`${state.URL}/game/guess`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json', 
                Authorization: `Bearer ${currentToken}`
            },
            body: JSON.stringify({ guessId: guess.id })
        });
        
        if (!resGuess.ok) {
            const errData = await resGuess.json();
            alert(errData.msg || "Error sending guess");
            state.user.tries = Math.max(0, (state.user.tries || 1) - 1);
            elements.chance_count.textContent = `${5 - state.user.tries} / 5`;
            return;
        }
        
        const stateData = await resGuess.json();
        display_result(guess, stateData.comparison);
        state.user.tries = stateData.tries;
        elements.chance_count.textContent = `${5 - state.user.tries} / 5`;
        
        if (stateData.isCorrect) {
            state.game_over = true;
            set_search_disabled(elements, true);
            elements.streak_count.textContent = stateData.streak;
            await update_social_dashboards(elements);
            setTimeout(() => {
                alert(`Correct! The champion was ${stateData.championName}! Current streak: ${stateData.streak}`);
            }, 50);
            return;
        }
        if (stateData.tries >= 5) {
            state.game_over = true;
            set_search_disabled(elements, true);
            elements.streak_count.textContent = 0;
            await update_social_dashboards(elements);
            setTimeout(() => {
                alert("Skill issue! Streak reset to 0.");
            }, 50);
        }
    } catch (err) {
        console.error("Error processing guess:", err);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const elements = {
        auth_view: document.getElementById('auth-view'),
        game_view: document.getElementById('game-view'),
        auth_form: document.getElementById('auth-form'),
        form_title: document.getElementById('form-title'),
        submit: document.getElementById('submit-btn'),
        toggle_form: document.getElementById('toggle-form'),
        logout: document.getElementById('logout-btn'),
        search_form: document.getElementById('search-form'),
        search_input: document.getElementById('search-input'),
        search_btn: document.querySelector('#search-form button[type="submit"]') || document.querySelector('#search-form input[type="submit"]'),
        champion_list: document.getElementById('champion-list'),
        chance_count: document.getElementById('chance-count'),
        leaderboard_body: document.getElementById('leaderboard-body'),
        shame_wall: document.getElementById('shame-wall'),
        guide_container: document.getElementById('guide-icons-container'),
        results_container: document.getElementById('results-container'),
        streak_count: document.getElementById('streak-count')
    };

    elements.toggle_form.addEventListener('click', () => {
        state.logged = !state.logged;
        toggle_form_ui(elements, state.logged);
        if (!state.game_over) {
            set_search_disabled(elements, false);
        }
    });

    elements.auth_form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const endpoint = state.logged ? '/auth/login' : '/auth/register';

        try {
            const res = await fetch(`${state.URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();

            if (!res.ok) {
                alert(data.msg || "Authentication failed");
                return;
            }

            if (state.logged) {
                localStorage.setItem('token', data.token);
                check_state(elements);
            } else {
                alert("Registration successful");
                state.logged = true;
                elements.toggle_form.click();
            }
        } catch (err) {
            console.error(err);
            alert("Could not connect to backend server");
        }
    });

    elements.logout.addEventListener('click', () => {
        localStorage.removeItem('token');
        state.champions = [];
        state.game_over = false;
        elements.results_container.innerHTML = '';
        elements.chance_count.textContent = '5 / 5'; 
        set_search_disabled(elements, false);
        check_state(elements);
    });

    elements.search_input.addEventListener('input', (event) => {
        update_dropdown(elements, event.target.value.trim().toLowerCase());
    });

    document.addEventListener('click', (event) => {
        if (!elements.search_input.contains(event.target) && !elements.champion_list.contains(event.target)) {
            elements.champion_list.classList.add('hidden');
        }
    });

    elements.search_form.addEventListener('submit', async (event) => {
        event.preventDefault();    
        if (state.game_over) {
            alert("The game is already over");
            return;
        }
        const user_guess = elements.search_input.value.trim().toLowerCase();
        const guess = state.champions.find(champ => champ.name.toLowerCase() === user_guess);
        if (!guess) {
            alert("Champion not found");
            return;
        }
        elements.champion_list.classList.add('hidden');
        elements.search_input.value = '';
        await check_guess(elements, guess);
    });
    check_state(elements);
});

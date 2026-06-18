import { display_result } from './display.js';

window.addEventListener('DOMContentLoaded', async () => {
    const URL = 'http://localhost:3001';
    
    const auth_view = document.getElementById('auth-view');
    const game_view = document.getElementById('game-view');
    
    const auth_form = document.getElementById('auth-form');
    const form_title = document.getElementById('form-title');
    const submit = document.getElementById('submit-btn');
    const toggle_form = document.getElementById('toggle-form');
    const logout = document.getElementById('logout-btn');

    const search_form = document.getElementById('search-form');
    const search_input = document.getElementById('search-input');
    const champion_list = document.getElementById('champion-list');

    const chance_count_display = document.getElementById('chance-count');

    const leaderboard_body = document.getElementById('leaderboard-body');
    const shame_wall = document.getElementById('shame-wall');

    let logged = true;
    let game_over = false;
    let user = null;
    let champions = [];

    function check_state() {
        const token = localStorage.getItem('token');
        if (token) {
            auth_view.classList.add('hidden');
            game_view.classList.remove('hidden');
            init_game(token);
        } else {
            game_view.classList.add('hidden');
            auth_view.classList.remove('hidden');
        }
    }

    function set_search_disabled(disabled) {
        search_input.disabled = disabled;
        const search_btn = search_form.querySelector('button[type="submit"]') || search_form.querySelector('input[type="submit"]');
        if (search_btn) {
            search_btn.disabled = disabled;
        }
        if (disabled) {
            search_input.placeholder = "See you tomorrow.";
        } else {
            search_input.placeholder = "Search for a champion...";
        }
    }

    async function update_social_dashboards() {
        try {
            const leaderboardRes = await fetch(`${URL}/game/leaderboard`);
            if (leaderboardRes.ok && leaderboard_body) {
            const winners = await leaderboardRes.json();
            leaderboard_body.innerHTML = winners.map((w, index) => `
                <tr>
                    <td><strong>${index + 1}.</strong> ${w.username}</td>
                    <td>${w.tries}</td>
                </tr>
            `).join('') || '<tr><td colspan="2" style="text-align:center;">No winners yet today</td></tr>';
            }
            const shameRes = await fetch(`${URL}/game/shame`);
            if (shameRes.ok && shame_wall) {
                const losers = await shameRes.json();
                shame_wall.innerHTML = losers.map(l => `
                    <span class="shame-badge">${l.username}</span>
                `).join('') || '<p style="text-align:center; color:#888;">Nobody is shameful today</p>';
            }
        } catch (err) {
            console.error("Dashboard component sync crash:", err);
        }
    }

    function populate_guide_icons(championsList) {
        const guideContainer = document.getElementById('guide-icons-container');
        if (!guideContainer) return;
        guideContainer.innerHTML = '';
        const sortedChamps = [...championsList].sort((a, b) => a.name.localeCompare(b.name));
        sortedChamps.forEach(champ => {
            const img = document.createElement('img');
            img.src = champ.assets?.icon || champ.icon_url || `img/champions/default.png`; 
            img.alt = champ.name;
            img.className = 'guide-champ-icon';
            img.title = champ.name; 
            guideContainer.appendChild(img);
        });
    }

    toggle_form.addEventListener('click', () => {
        logged = !logged;
        form_title.textContent = logged ? 'Sign In to Anivdle' : 'Register Account';
        submit.textContent = logged ? 'Login' : 'Register';
        toggle_form.textContent = logged ? "Create account" : "Sign In";
        if (!game_over) {
            set_search_disabled(false);
        }
    });

    auth_form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const endpoint = logged ? '/auth/login' : '/auth/register';

        try {
            const res = await fetch(`${URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();

            if (!res.ok) {
                alert(data.msg || "Authentication failed");
                return;
            }

            if (logged) {
                localStorage.setItem('token', data.token);
                check_state();
            } else {
                alert("Registration successful");
                logged = true;
                toggle_form.click();
            }
        } catch (err) {
            console.error(err);
            alert("Could not connect to backend server");
        }
    });

    logout.addEventListener('click', () => {
        localStorage.removeItem('token');
        champions = [];
        game_over = false;
        document.getElementById('results-container').innerHTML = '';
        chance_count_display.textContent = '5 / 5'; 
        set_search_disabled(false);
        check_state();
    });

    async function init_game(token) {
        try {
            const userRes = await fetch(`${URL}/game/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            user = await userRes.json();
            if (user && user.has_won === 1) {
                game_over = true;
                set_search_disabled(true);
                if (user.streak !== undefined) document.getElementById('streak-count').textContent = user.streak;
                chance_count_display.textContent = `${5 - user.tries} / 5`;
                await update_social_dashboards();
                return;
            }
            if (user && user.streak !== undefined) {
                document.getElementById('streak-count').textContent = user.streak;
            }
            if (user && user.tries !== undefined) {
                chance_count_display.textContent = `${5 - user.tries} / 5`;
            }
            if (user && user.tries >= 5) {
                game_over = true;
                set_search_disabled(true);
                await update_social_dashboards();
                setTimeout(() => { alert("Skill issue"); }, 50);
                return;
            }
            const championRes = await fetch(`${URL}/game/champions`);
            champions = await championRes.json();
            populate_guide_icons(champions);
            await fetch(`${URL}/game/daily`, { headers: { Authorization: `Bearer ${token}` } });
            set_search_disabled(false);
            await update_social_dashboards();
        } catch (err) {
            console.error("Initialization error:", err);
        }
    }

    async function check_guess(guess) {
        if (game_over) return;
        if (!guess.assets) {
            guess.assets = { icon: guess.icon_url };
        }
        const currentToken = localStorage.getItem('token');
        try {
            const resGuess = await fetch(`${URL}/game/guess`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}`},
                    body: JSON.stringify({ guessId: guess.id })
            });
            if (!resGuess.ok) {
                const errData = await resGuess.json();
                alert(errData.msg || "Error sending guess");
                user.tries = Math.max(0, (user.tries || 1) - 1);
                chance_count_display.textContent = `${5 - user.tries} / 5`;
                return;
            }
            const stateData = await resGuess.json();
            display_result(guess, stateData.comparison);
            user.tries = stateData.tries;
            chance_count_display.textContent = `${5 - user.tries} / 5`;
            if (stateData.isCorrect) {
                game_over = true;
                set_search_disabled(true);
                document.getElementById('streak-count').textContent = stateData.streak;
                await update_social_dashboards();
                setTimeout(() => {
                    alert(`Correct! The champion was ${stateData.championName}! Current streak: ${stateData.streak}`);
                }, 50);
                return;
            }
            if (stateData.tries >= 5) {
                game_over = true;
                set_search_disabled(true);
                document.getElementById('streak-count').textContent = 0;
                await update_social_dashboards();
                setTimeout(() => {
                    alert("Skill issue! Streak reset to 0.");
                }, 50);
            }
        } catch (err) {
            console.error("Error processing guess:", err);
        }
    }

    function update_dropdown(query) {
        champion_list.innerHTML = '';
        if (!query) {
            champion_list.classList.add('hidden');
            return;
        }
        const matches = champions.filter(champ => champ.name.toLowerCase().startsWith(query))
            .sort((a, b) => a.name.localeCompare(b.name));
        if (matches.length === 0) {
            champion_list.classList.add('hidden');
            return;
        }
        champion_list.classList.remove('hidden');
        matches.forEach(champ => {
            const item = document.createElement('div');
            item.className = 'dropdown-item';
            item.textContent = champ.name;
            item.addEventListener('click', () => {
                search_input.value = champ.name;
                champion_list.classList.add('hidden');
                search_input.focus();
            });
            champion_list.appendChild(item);
        });
    }

    search_input.addEventListener('input', (event) => {
        update_dropdown(event.target.value.trim().toLowerCase());
    });

    document.addEventListener('click', (event) => {
        if (!search_input.contains(event.target) && !champion_list.contains(event.target)) {
            champion_list.classList.add('hidden');
        }
    });

    search_form.addEventListener('submit', async (event) => {
        event.preventDefault();    
        if (game_over) {
            alert("The game is already over");
            return;
        }
        const user_guess = search_input.value.trim().toLowerCase();
        const guess = champions.find(champ => champ.name.toLowerCase() === user_guess);
        if (!guess) {
            alert("Champion not found");
            return;
        }
        champion_list.classList.add('hidden');
        search_input.value = '';
        await check_guess(guess);
    });
    check_state();
});

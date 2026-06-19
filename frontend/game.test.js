// @vitest-environment jsdom
import { describe, test, expect, beforeEach } from 'vitest';
import { set_search_disabled, toggle_form_ui, update_dropdown, state } from './game.js';

describe('Anivdle Frontend Unit Tests', () => {
    let mockElements;

    beforeEach(() => {
        mockElements = {
            search_input: document.createElement('input'),
            search_btn: document.createElement('button'),
            form_title: document.createElement('h2'),
            submit: document.createElement('button'),
            toggle_form: document.createElement('div')
        };
    });

    test('set_search_disabled(true) should disable input and change placeholder', () => {
        set_search_disabled(mockElements, true);

        expect(mockElements.search_input.disabled).toBe(true);
        expect(mockElements.search_btn.disabled).toBe(true);
        expect(mockElements.search_input.placeholder).toBe("See you tomorrow.");
    });

    test('set_search_disabled(false) should enable input and show default placeholder', () => {
        set_search_disabled(mockElements, false);

        expect(mockElements.search_input.disabled).toBe(false);
        expect(mockElements.search_btn.disabled).toBe(false);
        expect(mockElements.search_input.placeholder).toBe("Search for a champion...");
    });

    test('toggle_form_ui should set login layout text when logged is true', () => {
        toggle_form_ui(mockElements, true);

        expect(mockElements.form_title.textContent).toBe('Sign In to Anivdle');
        expect(mockElements.submit.textContent).toBe('Login');
        expect(mockElements.toggle_form.textContent).toBe('Create account');
    });

    test('toggle_form_ui should set registration layout text when logged is false', () => {
        toggle_form_ui(mockElements, false);

        expect(mockElements.form_title.textContent).toBe('Register Account');
        expect(mockElements.submit.textContent).toBe('Register');
        expect(mockElements.toggle_form.textContent).toBe('Sign In');
    });

    test('update_dropdown should filter champions and render them in the dropdown', () => {
        const listContainer = document.createElement('div');
        const inputField = document.createElement('input');
        const elements = { champion_list: listContainer, search_input: inputField };
        state.champions = [{ name: 'Teemo' }, { name: 'Anivia' }, { name: 'Annie' }];
        update_dropdown(elements, 'an');

        expect(listContainer.classList.contains('hidden')).toBe(false);
        const items = listContainer.querySelectorAll('.dropdown-item');

        expect(items).toHaveLength(2);
        expect(items[0].textContent).toBe('Anivia');
        expect(items[1].textContent).toBe('Annie');
    });
});

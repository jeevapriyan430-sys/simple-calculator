// script.js — calculator logic, written to match the given HTML/CSS as-is.
// No HTML or CSS structure is changed. This file only reads/writes into
// .displaybox and listens on the existing buttons.

document.addEventListener('DOMContentLoaded', () => {
    const displaybox = document.querySelector('.displaybox');
    const buttons = document.querySelectorAll('.buttons button');

    let expression = '';   // committed part of the expression, e.g. "12+"
    let current = '0';     // the number currently being typed
    let justEvaluated = false; // true right after "=" was pressed

    // -------- display --------

    function render(text, isError = false) {
        displaybox.textContent = text;
        // visually distinguish an error line from a normal result,
        // without touching the CSS file
        displaybox.style.color = isError ? '#c0392b' : 'white';
        displaybox.style.fontSize = isError ? '18px' : '';
    }

    function updateDisplay() {
        render((expression + current) || '0');
    }

    // -------- helpers --------

    // "*" is the only multiply symbol now — "X" (id="btn") is used as backspace instead.
    function normalizeOperator(label) {
        return label;
    }

    function isOperatorLabel(label) {
        return label === '+' || label === '-' || label === '*' || label === '/';
    }

    // -------- input handlers --------

    function handleDigit(d) {
        if (justEvaluated) {
            expression = '';
            current = '0';
            justEvaluated = false;
        }
        current = (current === '0') ? d : current + d;
        updateDisplay();
    }

    function handleDecimal() {
        if (justEvaluated) {
            expression = '';
            current = '0';
            justEvaluated = false;
        }
        if (!current.includes('.')) {
            current += (current === '' ? '0.' : '.');
            updateDisplay();
        }
    }

    function handlePercent() {
        // treats % as "convert current number to a percentage" (e.g. 50 -> 0.5),
        // which is how +/- style calculators usually behave.
        if (current === '' || current === '-') return;
        const num = parseFloat(current);
        current = String(num / 100);
        updateDisplay();
    }

    function handleToggleSign() {
        if (current === '' || current === '0') return;
        current = current.startsWith('-') ? current.slice(1) : '-' + current;
        updateDisplay();
    }

    function handleOperator(rawLabel) {
        const op = normalizeOperator(rawLabel);
        justEvaluated = false;

        // nothing typed yet: only allow starting a negative number
        if (current === '' && expression === '') {
            if (op === '-') {
                current = '-';
                updateDisplay();
            }
            return;
        }

        // user is mid-way through typing "-" only, or pressed an operator
        // right after another operator: swap the pending operator instead
        // of stacking symbols like "5+*"
        if (current === '' || current === '-') {
            if (op === '-' && current === '') {
                current = '-';
                updateDisplay();
                return;
            }
            if (expression.length > 0) {
                expression = expression.slice(0, -1) + op;
            }
            updateDisplay();
            return;
        }

        expression += current + op;
        current = '';
        updateDisplay();
    }

    function handleClear() {
        // "C" — deletes everything
        expression = '';
        current = '0';
        justEvaluated = false;
        render('0');
    }

    function handleBackspace() {
        // "X" — deletes one character at a time
        if (justEvaluated) {
            // after "=", start fresh instead of editing the result digit by digit
            handleClear();
            return;
        }

        if (current.length > 0) {
            current = current.slice(0, -1);
        } else if (expression.length > 0) {
            // current is empty: remove the trailing operator from the
            // committed expression and let the user keep editing that number
            expression = expression.slice(0, -1);
        }

        if (current === '') {
            current = '0';
        }
        updateDisplay();
    }

    function handleEquals() {
        const full = expression + current;

        if (full.trim() === '' || full === '-') {
            render('0');
            return;
        }

        // expression ends with an operator/decimal point -> incomplete input
        if (/[+\-*/.]$/.test(full)) {
            render('Syntax Error', true);
            return;
        }

        // two operators in a row (other than a valid leading/embedded "-")
        if (/[+*/]{2,}/.test(full) || /[+\-*/]{3,}/.test(full) || /^[+*/]/.test(full)) {
            render('Syntax Error', true);
            return;
        }

        // anything outside digits, operators, "." and "-" got in somehow
        if (!/^-?[0-9+\-*/.]*$/.test(full)) {
            render('Invalid Input', true);
            return;
        }

        let result;
        try {
            result = Function('"use strict"; return (' + full + ')')();
        } catch (err) {
            // covers malformed expressions the checks above didn't catch
            render('Syntax Error', true);
            return;
        }

        if (typeof result !== 'number' || Number.isNaN(result)) {
            render('Invalid Operation', true);
            return;
        }

        if (!Number.isFinite(result)) {
            // e.g. 5/0
            render('Cannot Divide by 0', true);
            return;
        }

        // trim floating point noise, e.g. 0.1 + 0.2
        result = Math.round(result * 1e10) / 1e10;

        expression = '';
        current = String(result);
        justEvaluated = true;
        updateDisplay();
    }

    // -------- wire up the existing buttons --------

    buttons.forEach(btn => {
        const label = btn.textContent.trim();

        btn.addEventListener('click', () => {
            if (/^[0-9]$/.test(label)) {
                handleDigit(label);
            } else if (label === '.') {
                handleDecimal();
            } else if (label === '%') {
                handlePercent();
            } else if (label === '+/-') {
                handleToggleSign();
            } else if (label === 'C') {
                handleClear();
            } else if (label === 'X') {
                handleBackspace();
            } else if (label === '=') {
                handleEquals();
            } else if (isOperatorLabel(label)) {
                handleOperator(label);
            }
        });
    });

    render('0');
});
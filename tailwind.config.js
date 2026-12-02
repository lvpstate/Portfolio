/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./index.html'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                ink: {
                    base: '#110b1d',
                    light: '#1e1530',
                    card: '#281c40',
                    border: '#3b2b5c'
                },
                gold: {
                    DEFAULT: '#ffc947',
                    hover: '#ffe082',
                    glow: 'rgba(255, 201, 71, 0.35)'
                },
                coral: {
                    DEFAULT: '#d4665c',
                    light: '#f7b58b'
                },
                cream: {
                    DEFAULT: '#fff2e0',
                    muted: '#c4b5a3'
                }
            },
            fontFamily: {
                display: ['Unbounded', 'sans-serif'],
                body: ['Manrope', 'sans-serif']
            },
            boxShadow: {
                'glow-gold': '0 0 25px -5px rgba(255, 201, 71, 0.4)',
                'glow-coral': '0 0 25px -5px rgba(212, 102, 92, 0.4)',
                'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }
        }
    },
    plugins: []
};
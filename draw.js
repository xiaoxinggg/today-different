// Original small drawings for the action buttons
function artIcon(type) {
const paths={
light:`<ellipse cx="48" cy="70" rx="36" ry="4" fill="#dce2c7" stroke="none"/>
<path d="M64 36C92 22 87 61 63 57" stroke="#567458" stroke-width="6"/><path d="M64 36C92 22 87 61 63 57" stroke="#a2bd85" stroke-width="3"/>
<path fill="#a3bd84" d="M19 31Q15 76 46 68Q70 70 68 32Z"/><path fill="#789760" stroke="none" d="M21 38Q24 71 58 65Q17 81 21 38"/>
<ellipse fill="#f9fae7" cx="43.5" cy="31" rx="24.5" ry="7"/><ellipse fill="#95623b" cx="44" cy="33" rx="20" ry="4"/>
<path stroke="#fffdf3" stroke-width="6" d="M42 46v12m-6-6h12m-10-4 8 8m-8 0 8-8"/><circle fill="#ffd248" stroke="none" cx="42" cy="52" r="3"/>
<path d="M34 20C24 12 42 12 34 5m11 15C37 14 56 10 48 3m8 17c-4-5 6-7 4-12" stroke="#8d9e7b"/>
<path stroke="#84995e" d="m12 24-6-5m12-1-3-9M8 32H3"/>`,
write:`<ellipse cx="44" cy="69" rx="36" ry="4" fill="#f4d2b2" stroke="none"/>
<g transform="rotate(-11 44 44)"><path fill="#d57d45" d="M21 15h47v52H21q-4 0-4-4V19Z"/><path fill="#ffe8c1" d="M23 18h43v46H23q-6 0-5-3V20Z"/>
<rect x="17" y="10" width="47" height="51" rx="3" fill="#ffb662"/><path d="M25 11v49M13 19h7m-7 11h7m-7 11h7m-7 11h7"/><rect fill="#fffbeb" x="32" y="18" width="24" height="15" rx="1"/><path d="M37 24h14m-14 4h10" stroke-width="1"/></g>
<g transform="rotate(35 70 40)"><rect x="65" y="10" width="10" height="44" rx="2" fill="#fa7243"/><path fill="#ffeabf" d="m65 54 5 13 5-13ZM65 16h10v4H65Z"/><path d="m69 63 1 4 1-4M69 21v31"/></g><path stroke="#e09339" d="m67 11 2-6m6 9 5-4M8 52l-5 3"/>`,
rest:`<ellipse fill="#dedcf0" stroke="none" cx="48" cy="66" rx="42" ry="6"/>
<path fill="#ef9946" d="M22 60C17 21 77 18 81 46C86 72 50 65 22 60Z"/>
<path fill="#d68132" stroke="none" d="M53 30q3 26 9 1l6 2q-2 22 7 5Q70 28 53 30"/>
<path fill="#ffb65c" d="M10 45 12 27l13 10q7-3 12-1l12-8-2 15c13 12-3 24-21 22C5 63 4 55 10 45Z"/>
<path fill="#fff2d9" stroke="none" d="M9 54q13 3 19-6 9 11 22 6-17 19-41 0"/><path fill="#d27832" stroke="none" d="M25 37q3 17 6 0l4-.5q0 14 5-1"/>
<path d="M15 49q3 4 7 0m12 0q3 4 7 0M25 53l3 2 2-2zM3 52l8 2m-7 6 8-2m33-5 9-2m-9 6 8 2"/>
<path fill="#ffb45b" d="M78 40Q96 68 48 68c-10 0-9-10 0-10q35 2 30-18"/><path d="M59 59l2 7m6-9 3 6m5-10 4 4" stroke="#d77932" stroke-width="4"/>
<path stroke="#8479a8" d="M20 20h6l-6 6h7M32 10h9l-9 10h10M51 4h13L51 17h14"/>`}
return `<svg class="sketch" aria-hidden="true" viewBox="0 0 92 80" fill="none" stroke="#584334" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[type]}</svg>`
}

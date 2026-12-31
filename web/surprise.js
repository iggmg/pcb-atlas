'use strict'
// Original service mascot. Separate from the board scene and from all measurement data.
onDashboardAnniversary(()=>{
 const sticker=document.createElement('div')
 sticker.id='konturBear'
 sticker.setAttribute('role','status')
 sticker.innerHTML=`
  <div class="kbTalk">Лови вайбкодира дашбордиста!<button type="button" aria-label="Закрыть пасхалку">×</button></div>
  <svg viewBox="0 0 260 217" aria-hidden="true" fill="#ae633d" stroke="#311c22" stroke-linejoin="round" stroke-linecap="round" stroke-width="4">
   <defs>
    <linearGradient id="kbFur" x2=".32" y2="1"><stop stop-color="#d88f54"/><stop offset="1" stop-color="#994c31"/></linearGradient>
    <linearGradient id="kbSuit" x2=".2" y2="1"><stop stop-color="#50e9c9"/><stop offset="1" stop-color="#238e85"/></linearGradient>
   </defs>
   <g transform="rotate(-6 137 121)">
    <path d="M68 184Q57 158 79 141Q96 125 145 124Q204 120 224 152Q239 177 218 203L72 202Z" fill="url(#kbSuit)"/>
    <path d="M111 139Q143 181 181 134L183 193H105Z" fill="#183444"/>
    <path d="M88 141L111 132L123 152L103 164ZM184 131L197 139L175 164L161 153Z" fill="#6df5d8"/>
    <path d="M198 158L191 184H216M101 161L92 189" fill="none"/>
    <path d="M175 171L183 174" stroke="#f0fff3"/>
    <g fill="url(#kbFur)">
     <circle cx="94" cy="66" r="24"/><circle cx="194" cy="65" r="24"/>
     <g fill="#71342e" stroke-width="3"><circle cx="94" cy="66" r="13"/><circle cx="194" cy="65" r="13"/></g>
     <path d="M89 78C101 27 191 24 202 83L209 102L204 101C218 135 183 151 152 153C113 156 77 135 84 110L77 113L85 93Z"/>
    </g>
    <path d="M96 102Q93 124 111 131L99 130Q115 149 152 148Q185 148 198 126L186 129Q195 123 196 113" fill="#9a4d35" stroke="none"/>
    <path d="M95 94Q101 86 113 88M152 84Q163 80 172 88" fill="none" stroke-width="6"/>
    <g fill="#301e24" stroke="none"><ellipse cx="107" cy="101" rx="5" ry="7"/><ellipse cx="161" cy="98" rx="5" ry="7"/></g>
    <g fill="white" stroke="none"><circle cx="106" cy="98" r="2"/><circle cx="160" cy="95" r="2"/></g>
    <path d="M109 117C112 103 133 97 146 104C169 110 171 140 142 144C119 149 97 136 109 117Z" fill="#ffe0ad" stroke-width="2.5"/>
    <path d="M119 111C120 104 142 105 142 111C142 115 135 121 130 120Q119 118 119 111Z" fill="#301e24" stroke-width="2"/>
    <path d="M124 110L131 109" stroke="#fff4cd" stroke-width="2"/>
    <path d="M122 125Q128 128 132 122Q145 128 153 116Q152 136 138 138Q128 138 122 125Z" fill="#502128" stroke-width="3"/>
    <path d="M130 133Q140 125 146 132Q139 141 130 133" fill="#ff896f" stroke="none"/>
    <path d="M179 111L175 114M187 110L183 113M96 116L93 118" fill="none" stroke="#ee9668" stroke-width="3"/>
    <path d="M92 72Q95 33 135 28C166 22 191 38 197 68L184 78Q146 61 92 72Z" fill="#ff9c42"/>
    <path d="M147 29Q172 42 167 70M128 30Q104 41 106 65" fill="none" stroke="#a34826" stroke-width="2.4"/>
    <path d="M186 77Q137 65 88 84Q63 91 64 78Q88 58 151 62Q181 64 186 77Z" fill="#ffbc54"/>
    <path d="M111 52H123L127 42L132 55L136 47L148 47" fill="none" stroke-width="3.8"/>
   </g>
   <path d="M95 164Q83 145 67 142L55 107L21 115Q27 175 64 186L91 189" fill="url(#kbSuit)"/>
   <path d="M34 142L47 157M65 149L70 159" stroke="#217974" stroke-width="3"/>
   <g class="kbFinger">
    <path d="M30 121C22 109 12 98 16 83L26 33C28 19 45 20 45 35L42 70Q52 64 58 74Q71 70 74 82Q87 83 83 97Q81 110 64 121Z" fill="url(#kbFur)"/>
    <path d="M42 72L40 83M59 75L57 89M74 83L70 94" fill="none"/>
    <path d="M22 86Q29 78 41 84L55 91Q67 100 55 105Q50 107 42 103L35 101" fill="#d58d56" stroke-width="3.5"/>
    <path d="M34 32L30 54" stroke="#ffe1ad" stroke-width="3"/>
    <path d="M22 120L64 110L70 126L26 136Z" fill="#ffb246"/><circle cx="57" cy="120" r="3" fill="#322123" stroke-width="1"/>
    <g fill="none" stroke="#72ffe2" stroke-width="5"><path d="M12 35L4 30M20 20L14 10M50 16L57 6M58 28L72 24"/></g>
   </g>
   <path d="M70 190Q84 168 99 179Q110 165 120 182Q139 172 140 194L134 205L71 204Z" fill="#d18a53"/>
   <path d="M98 181L95 191M119 182L118 191" fill="none" stroke-width="3"/>
   <path d="M25 202H227" stroke="#73f5d6" stroke-width="7"/>
  </svg>
  <span>превед медвед</span>`
 document.body.append(sticker)
 const close=()=>{
  sticker.remove()
  document.removeEventListener('keydown',escape)
  document.removeEventListener('focusin',editing)
  clearTimeout(timer)
 }
 const escape=e=>{if(e.key==='Escape')close()}
 const editing=e=>{if(e.target.closest('input, textarea, select, dialog, [contenteditable=true]'))close()}
 const timer=setTimeout(close,15000)
 document.addEventListener('keydown',escape)
 document.addEventListener('focusin',editing)
 sticker.onclick=close
})

/* =========================================
   SoRIDE SHARED VEHICLE
   One car design, dynamic body color
   ========================================= */

function getCarPalette(colorName = "Silver") {
  const colors = {
    black: {
      body: "#242424",
      dark: "#111111",
      highlight: "#525252",
    },

    silver: {
      body: "#bfc4ca",
      dark: "#8d949c",
      highlight: "#e3e6e9",
    },

    gray: {
      body: "#7f8790",
      dark: "#555c64",
      highlight: "#afb5bb",
    },

    grey: {
      body: "#7f8790",
      dark: "#555c64",
      highlight: "#afb5bb",
    },

    white: {
      body: "#f4f4f4",
      dark: "#c7c7c7",
      highlight: "#ffffff",
    },

    red: {
      body: "#c83f47",
      dark: "#89272d",
      highlight: "#e46a70",
    },

    blue: {
      body: "#426bb4",
      dark: "#294879",
      highlight: "#6990d0",
    },

    orange: {
      body: "#f28c28",
      dark: "#b95314",
      highlight: "#ffbc6b",
    },

    yellow: {
      body: "#e0b52c",
      dark: "#9d7b16",
      highlight: "#f2d56f",
    },

    purple: {
      body: "#762c8c",
      dark: "#4c175d",
      highlight: "#a05ab1",
    },

    pink: {
      body: "#e162a6",
      dark: "#b5004c",
      highlight: "#e683b9",
    },

    green: {
      body: "#4e9166",
      dark: "#326044",
      highlight: "#7ab18c",
    },
  };

  const key = colorName.toLowerCase().trim();

  return colors[key] || colors.silver;
}

function renderCarIcon(colorName = "Silver") {
  colorName = String(colorName ?? "Silver");
  const label = colorName.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );

  const color = getCarPalette(colorName);

  return `

    <svg
      class="soride-car-svg"
      viewBox="0 0 520 250"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="${label} car"
    >


      <!-- ======================
           SHADOW
           ====================== -->

      <ellipse
        cx="260"
        cy="208"
        rx="190"
        ry="18"
        fill="rgba(0,0,0,0.13)"
      />


      <!-- ======================
           LOWER BODY
           ====================== -->

      <path
        d="
          M58 147

          C67 126
          84 115
          112 109

          L160 99

          C184 66
          220 51
          277 51

          C326 51
          364 67
          397 101

          L449 112

          C468 116
          481 128
          484 146

          L486 161

          C487 174
          478 183
          464 184

          L72 184

          C52 184
          40 175
          40 160

          C40 152
          47 148
          58 147
        "
        fill="${color.body}"
      />


      <!-- ======================
           BODY DARK LOWER TRIM
           ====================== -->

      <path
        d="
          M46 165
          C70 171 95 174 124 174

          L445 174

          C461 174
          473 169
          482 160

          L484 166

          C484 178
          476 184
          463 184

          L71 184

          C55 184
          46 178
          46 165
        "
        fill="${color.dark}"
        opacity="0.35"
      />


      <!-- ======================
           ROOF / CABIN
           ====================== -->

      <path
        d="
          M167 99

          C192 66
          224 56
          274 56

          C318 56
          352 70
          384 101

          L167 99
        "
        fill="${color.body}"
      />


      <!-- ======================
           WINDOWS
           ====================== -->

      <path
        d="
          M183 96

          C202 73
          227 65
          260 65

          L260 96
          Z
        "
        fill="#293247"
      />


      <path
        d="
          M269 65

          C309 65
          337 76
          366 99

          L269 97
          Z
        "
        fill="#293247"
      />


      <!-- WINDOW HIGHLIGHT -->

      <path
        d="
          M194 89
          C212 72
          230 69
          251 69
        "
        fill="none"
        stroke="#69758a"
        stroke-width="5"
        stroke-linecap="round"
        opacity="0.5"
      />


      <!-- ======================
           BODY HIGHLIGHT
           ====================== -->

      <path
        d="
          M81 132

          C153 111
          245 106
          395 111
        "
        fill="none"
        stroke="${color.highlight}"
        stroke-width="7"
        stroke-linecap="round"
        opacity="0.65"
      />


      <!-- ======================
           FRONT GRILLE
           ====================== -->

      <path
        d="
          M432 137
          L477 140
          L477 157
          L438 159
          Z
        "
        fill="#202020"
      />


      <!-- ======================
           FRONT HEADLIGHT
           ====================== -->

      <path
        d="
          M427 118
          L463 124
          L455 137
          L424 132
          Z
        "
        fill="#f5f1d5"
        stroke="#ddd8bb"
        stroke-width="2"
      />


      <!-- ======================
           REAR LIGHT
           ====================== -->

      <path
        d="
          M59 124
          L79 120
          L79 136
          L58 140
          Z
        "
        fill="#d84c55"
      />


      <!-- ======================
           DOOR LINES
           ====================== -->

      <line
        x1="263"
        y1="105"
        x2="263"
        y2="168"
        stroke="${color.dark}"
        stroke-width="2"
        opacity="0.4"
      />


      <line
        x1="351"
        y1="109"
        x2="351"
        y2="168"
        stroke="${color.dark}"
        stroke-width="2"
        opacity="0.35"
      />


      <!-- ======================
           HANDLES
           ====================== -->

      <rect
        x="278"
        y="120"
        width="25"
        height="5"
        rx="3"
        fill="${color.dark}"
        opacity="0.65"
      />


      <rect
        x="362"
        y="123"
        width="23"
        height="5"
        rx="3"
        fill="${color.dark}"
        opacity="0.65"
      />


      <!-- ======================
           WHEELS
           ====================== -->

      <!-- BACK -->

      <circle
        cx="139"
        cy="179"
        r="43"
        fill="#202020"
      />

      <circle
        cx="139"
        cy="179"
        r="27"
        fill="#676b73"
      />

      <circle
        cx="139"
        cy="179"
        r="15"
        fill="#b5b7bb"
      />

      <circle
        cx="139"
        cy="179"
        r="6"
        fill="#444"
      />


      <!-- FRONT -->

      <circle
        cx="400"
        cy="179"
        r="43"
        fill="#202020"
      />

      <circle
        cx="400"
        cy="179"
        r="27"
        fill="#676b73"
      />

      <circle
        cx="400"
        cy="179"
        r="15"
        fill="#b5b7bb"
      />

      <circle
        cx="400"
        cy="179"
        r="6"
        fill="#444"
      />


    </svg>

  `;
}

window.SoRideCar = {
  renderCarIcon,
  getCarPalette,
};

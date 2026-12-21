/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
        // Paleta de marca da Monte Verde Hospedagens
        olive: {
          DEFAULT: "#41452F",
          dark: "#33372A",
        },
        gold: {
          DEFAULT: "#D9902F",
          light: "#E8B060",
          darkmode: "#E3A24E",
        },
        cream: "#F5EBD3",
        bg: {
          light: "#F2EDE1",
          dark: "#2A2D21",
        },
        card: {
          light: "#FBF8F1",
          dark: "#353928",
        },
        ink: {
          light: "#2B2E20",
          dark: "#F3EAD5",
        },
        status: {
          disponivel: "#7E9C6E",
          disponivelBg: "#E3EBDB",
          checkin: "#D9902F",
          ocupado: "#6B7048",
          checkout: "#B5653A",
          manutencao: "#9A9A8E",
        },
        chart: {
          receita: "#D9902F",
          despesa: "#B5653A",
          lucro: "#4F7A45",
          poupanca: "#5E7FA0",
        },
      },
      fontFamily: {
        title: ["Marcellus", "serif"],
        body: ["Jost", "sans-serif"],
      },
    },
  },
  plugins: [],
};

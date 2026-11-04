// import Navbar from "../Components/layout/Navbar"
import Herosection from "../Components/common/HeroSection"
import Statistics from "../Components/common/Statistics";
import Services from "../Components/common/Services";
import Doctors from "../Components/common/Doctors";
import ApointmentCTA from "../Components/common/AppointmentCTA";
// import Footer from "../Components/layout/Footer";
import { useTheme } from "../context/ThemeContext";

function Home() {
  const { darkMode } = useTheme();

  return (
    <>
    {/* <Navbar/> */}
    <main>
    <Herosection/>
      <Statistics />
    <Services/>
    <Doctors/>
    <ApointmentCTA/>
    {/* <Footer/> */}
    </main>
        </>
  );
}

export default Home;
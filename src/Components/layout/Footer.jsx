import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaTwitter,
} from "react-icons/fa";

function Footer() {
  return (
    <footer className="bg-gray-950 px-6 py-12 text-gray-300">

      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-4">

        {/* Brand */}
        <div>
          <h2 className="text-2xl font-bold text-white">
            MediCare
          </h2>

          <p className="mt-4 leading-7 text-gray-400">
            A modern healthcare management platform designed
            to make healthcare simpler and more accessible.
          </p>

          <div className="mt-5 flex gap-3">
            <FaFacebookF size={20} />
            <FaInstagram size={20} />
            <FaTwitter size={20} />
            <FaLinkedinIn size={20} />
          </div>
        </div>

        {/* Company */}
        
        <div>
          <h3 className="font-semibold text-white">
            Company
          </h3>

          <div className="mt-4 space-y-3 text-sm">
            <p className="cursor-pointer hover:text-white">
              About Us
            </p>

            <p className="cursor-pointer hover:text-white">
              Our Doctors
            </p>

            <p className="cursor-pointer hover:text-white">
              Services
            </p>

            <p className="cursor-pointer hover:text-white">
              Contact
            </p>
          </div>
        </div>

        {/* Services */}
        <div>
          <h3 className="font-semibold text-white">
            Services
          </h3>

          <div className="mt-4 space-y-3 text-sm">
            <p>Emergency Care</p>
            <p>Doctor Consultation</p>
            <p>Laboratory</p>
            <p>Pharmacy</p>
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="font-semibold text-white">
            Contact
          </h3>

          <div className="mt-4 space-y-3 text-sm text-gray-400">
            <p>123 Healthcare Avenue</p>
            <p>Islamabad, Pakistan</p>
            <p>+92 300 1234567</p>
            <p>info@medicare.com</p>
          </div>
        </div>

      </div>

      <div className="mx-auto mt-10 max-w-7xl border-t border-gray-800 pt-6 text-center text-sm text-gray-500">
        © 2026 MediCare. All rights reserved.
      </div>

    </footer>
  );
}

export default Footer;
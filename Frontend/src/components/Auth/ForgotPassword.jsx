import { useState } from "react"; 
import { Link } from "react-router-dom";
import sideImage from "../../assets/circleLogoTp2.png";
import { toast, ToastContainer } from "react-toastify";
import { motion } from "framer-motion";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import Loader from "../Universal/Loader";
import ButtonLoader from "../Universal/ButtonLoader";
import {
  FaEnvelope,
  FaArrowLeft,
  FaCheckCircle,
  FaArrowRight,
} from "react-icons/fa";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const { backendUrl } = useTheme();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess(false);

    try {
      const response = await axios.post(
        `${backendUrl}/api/users/forgot-password`,
        { email },
      );

      if (response.data) {
        setSuccess(true);
        toast.success("Password reset link sent to your email!");
      }
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "An error occurred. Please try again later.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-gray-50">
      <Loader loading={isLoading} />

      {/* Left Section - Branding */}
      <div className="hidden lg:flex lg:w-1/2 h-screen relative items-center justify-center bg-gradient-to-br from-red-800 via-red-700 to-red-600 overflow-hidden">
        {/* Pattern overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.1)_1px,transparent_0)] bg-[length:40px_40px]"></div>

        {/* Side accent */}
        <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-b from-white/40 via-white/20 to-transparent"></div>

        <div className="text-center flex flex-col items-center px-12 relative z-10">
          {/* Logo with badge */}
          <div className="relative mb-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.6, type: "spring" }}
            >
              <img
                src={sideImage}
                alt="Company Logo"
                className="w-48 h-48 rounded-full bg-white p-6 shadow-2xl border-4 border-white/20"
              />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="max-w-lg"
          >
            <h3 className="text-3xl font-bold text-white mb-6">
              Reset Your Password
            </h3>

            <p className="text-lg text-white/90 leading-relaxed mb-10">
              Don't worry! We'll help you regain access to your account with
              enterprise-grade security. Follow the steps to securely reset your
              password.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Section - Reset Form */}
      <div className="w-full lg:w-1/2 h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-50 to-white">
        <div className="w-full max-w-md">
          {/* Reset Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100"
          >
            <div className="flex justify-center mb-8 lg:hidden">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <img
                  src={sideImage}
                  alt="Logo"
                  className="w-28 h-28 rounded-full bg-gradient-to-br from-white to-gray-50 p-4 shadow-xl border-4 border-white"
                />
              </motion.div>
            </div>

            {/* Back to Login */}
            <div className="mb-8">
              <Link
                to="/login"
                className="inline-flex items-center text-gray-600 hover:text-red-600 transition-colors group"
              >
                <FaArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                <span className="text-sm font-medium">Back to Login</span>
              </Link>
            </div>

            {/* Header */}
            <div className="text-center mb-10">
              <h1 className="text-2xl font-bold text-gray-900 mb-3">
                {!success ? "Forgot Password?" : "Check Your Email"}
              </h1>
              <p className="text-gray-600 text-sm">
                {!success
                  ? "Enter your email address and we'll send you a link to reset your password."
                  : "We've sent password reset instructions to your email."}
              </p>
            </div>

            {!success ? (
              <>
                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Email Field */}
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-semibold text-gray-800 mb-3"
                    >
                      <div className="flex items-center">
                        <FaEnvelope className="w-4 h-4 mr-2 text-gray-500" />
                        Email Address
                      </div>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaEnvelope className="w-5 h-5 text-gray-400" />
                      </div>
                      <input
                        type="email"
                        id="email"
                        placeholder="Enter your registered email"
                        value={email}
                        required
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-200 placeholder-gray-400 bg-gray-50/50 hover:bg-white group-hover:border-gray-300"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-gradient-to-r from-red-50 to-red-50/50 border border-red-200 rounded-xl"
                    >
                      <p className="text-sm text-red-700 flex items-center">
                        <svg
                          className="w-5 h-5 mr-3 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        {error}
                      </p>
                    </motion.div>
                  )}

                  {/* Info Box */}
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-50/50 border border-blue-200 rounded-xl">
                    <p className="text-sm text-blue-700 flex items-start">
                      <svg
                        className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      The password reset link will be valid for 15 minutes.
                      Please check your spam folder if you don't see the email.
                    </p>
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-red-600 via-red-500 to-red-600 text-white py-2.5 rounded-xl font-semibold hover:shadow-xl focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-300 shadow-lg hover:shadow-red-200 disabled:opacity-70 disabled:cursor-not-allowed group"
                    whileHover={{ scale: isLoading ? 1 : 1.02 }}
                    whileTap={{ scale: isLoading ? 1 : 0.98 }}
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center">
                        <ButtonLoader className="mr-3 text-white" />
                        Sending Reset Link...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center">
                        Send Reset Link
                        <FaArrowRight className="w-5 h-5 ml-2 transform group-hover:translate-x-1 transition-transform" />
                      </span>
                    )}
                  </motion.button>
                </form>
              </>
            ) : (
              /* Success State */
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-6"
              >
                {/* Success Icon */}
                <div className="flex justify-center">
                  <div className="relative">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", delay: 0.2 }}
                      className="w-20 h-20 rounded-full bg-gradient-to-br from-green-100 to-green-50 flex items-center justify-center"
                    >
                      <FaCheckCircle className="w-10 h-10 text-green-500" />
                    </motion.div>
                    <motion.div
                      className="absolute inset-0 rounded-full border-4 border-green-200"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1.3, opacity: 0 }}
                      transition={{ duration: 0.8, delay: 0.5 }}
                    />
                  </div>
                </div>

                {/* Success Message */}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    Check Your Inbox!
                  </h3>
                  <p className="text-gray-600 text-sm">
                    We've sent password reset instructions to{" "}
                    <span className="font-semibold text-gray-900">{email}</span>
                    . Please follow the link in the email to reset your
                    password.
                  </p>
                </div>

                {/* Tips */}
                <div className="p-4 bg-gradient-to-r from-green-50 to-green-50/50 border border-green-200 rounded-xl">
                  <ul className="text-sm text-green-700 space-y-2 text-left">
                    <li className="flex items-center">
                      <svg
                        className="w-4 h-4 mr-2 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      Check your spam folder if you don't see the email
                    </li>
                    <li className="flex items-center">
                      <svg
                        className="w-4 h-4 mr-2 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      The reset link expires in 15 minutes
                    </li>
                    <li className="flex items-center">
                      <svg
                        className="w-4 h-4 mr-2 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      Make sure to use a strong new password
                    </li>
                  </ul>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <button
                    onClick={() => setSuccess(false)}
                    className="w-full text-gray-600 hover:text-red-600 font-medium text-sm transition-colors"
                  >
                    Didn't receive it?{" "}
                    <span className="font-semibold">Resend email</span>
                  </button>

                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center w-full bg-gradient-to-r from-gray-100 to-gray-50 text-gray-700 py-2.5 rounded-xl font-medium hover:shadow-md focus:ring-2 focus:ring-gray-200 focus:ring-offset-2 transition-all duration-300 group"
                  >
                    <FaArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                    Return to Login
                  </Link>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </div>
  );
};

export default ForgotPassword;

import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import sideImage from "../../assets/circleLogoTp2.png";
import { toast, ToastContainer } from "react-toastify";
import { motion } from "framer-motion";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import Loader from "../Universal/Loader";
import ButtonLoader from "../Universal/ButtonLoader";
import {
  FaLock,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
  FaArrowLeft,
  FaArrowRight,
  FaCheck,
} from "react-icons/fa";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const { backendUrl } = useTheme();

  const validatePassword = (password) => {
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(
      password,
    );
    return { minLength, hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar };
  };

  const passwordValidation = validatePassword(newPassword);
  const isPasswordValid = Object.values(passwordValidation).every(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isPasswordValid) {
      setError("Please ensure your password meets all requirements.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(
        `${backendUrl}/api/users/reset-password`,
        {
          resetToken: token,
          newPassword: newPassword,
        },
      );

      if (response.data) {
        setSuccess(true);
        toast.success("Password reset successfully!");
        setTimeout(() => {
          navigate("/login");
        }, 3000);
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
              Create New Password
            </h3>

            <p className="text-lg text-white/90 leading-relaxed mb-10">
              Choose a strong, secure password to protect your account. Make
              sure it's unique and not used elsewhere.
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
                {!success ? "Create New Password" : "Password Reset Complete!"}
              </h1>
              <p className="text-gray-600 text-sm">
                {!success
                  ? "Your new password must be different from previously used passwords."
                  : "Your password has been successfully reset."}
              </p>
            </div>

            {!success ? (
              <>
                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* New Password Field */}
                  <div>
                    <label
                      htmlFor="newPassword"
                      className="block text-sm font-semibold text-gray-800 mb-3"
                    >
                      <div className="flex items-center">
                        <FaLock className="w-4 h-4 mr-2 text-gray-500" />
                        New Password
                      </div>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaLock className="w-5 h-5 text-gray-400" />
                      </div>
                      <input
                        type={showPassword ? "text" : "password"}
                        id="newPassword"
                        placeholder="Enter new password"
                        value={newPassword}
                        required
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-10 pr-12 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-200 placeholder-gray-400 bg-gray-50/50 hover:bg-white group-hover:border-gray-300"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>

                  {/* Password Requirements */}
                  {newPassword && (
                    <div className="space-y-3">
                      <p className="text-sm font-medium text-gray-700">
                        Password requirements:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(passwordValidation).map(
                          ([key, isValid]) => {
                            const labels = {
                              minLength: "8+ characters",
                              hasUpperCase: "Uppercase letter",
                              hasLowerCase: "Lowercase letter",
                              hasNumber: "Number",
                              hasSpecialChar: "Special character",
                            };

                            return (
                              <div
                                key={key}
                                className={`flex items-center text-sm ${isValid ? "text-green-600" : "text-gray-500"}`}
                              >
                                <div
                                  className={`w-5 h-5 mr-2 rounded-full flex items-center justify-center ${isValid ? "bg-green-100" : "bg-gray-100"}`}
                                >
                                  {isValid ? (
                                    <FaCheck className="w-3 h-3 text-green-600" />
                                  ) : (
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                                  )}
                                </div>
                                {labels[key]}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                  {/* Confirm Password Field */}
                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-sm font-semibold text-gray-800 mb-3"
                    >
                      <div className="flex items-center">
                        <FaLock className="w-4 h-4 mr-2 text-gray-500" />
                        Confirm Password
                      </div>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FaLock className="w-5 h-5 text-gray-400" />
                      </div>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        id="confirmPassword"
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        required
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-10 pr-12 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-200 placeholder-gray-400 bg-gray-50/50 hover:bg-white group-hover:border-gray-300"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>

                    {/* Password Match Indicator */}
                    {confirmPassword && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`mt-2 flex items-center text-sm ${newPassword === confirmPassword ? "text-green-600" : "text-red-600"}`}
                      >
                        <div
                          className={`w-5 h-5 mr-2 rounded-full flex items-center justify-center ${newPassword === confirmPassword ? "bg-green-100" : "bg-red-100"}`}
                        >
                          {newPassword === confirmPassword ? (
                            <FaCheck className="w-3 h-3 text-green-600" />
                          ) : (
                            <span className="text-xs font-bold">!</span>
                          )}
                        </div>
                        {newPassword === confirmPassword
                          ? "Passwords match"
                          : "Passwords do not match"}
                      </motion.div>
                    )}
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

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    disabled={
                      isLoading ||
                      !isPasswordValid ||
                      newPassword !== confirmPassword
                    }
                    className="w-full bg-gradient-to-r from-red-600 via-red-500 to-red-600 text-white py-2.5 rounded-xl font-semibold hover:shadow-xl focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-300 shadow-lg hover:shadow-red-200 disabled:opacity-70 disabled:cursor-not-allowed group"
                    whileHover={{ scale: isLoading ? 1 : 1.02 }}
                    whileTap={{ scale: isLoading ? 1 : 0.98 }}
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center">
                        <ButtonLoader className="mr-3 text-white" />
                        Resetting Password...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center">
                        Reset Password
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
                className="text-center space-y-8"
              >
                {/* Success Icon */}
                <div className="flex justify-center">
                  <div className="relative">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", delay: 0.2 }}
                      className="w-24 h-24 rounded-full bg-gradient-to-br from-green-100 to-green-50 flex items-center justify-center shadow-lg"
                    >
                      <FaCheckCircle className="w-12 h-12 text-green-500" />
                    </motion.div>
                    <motion.div
                      className="absolute inset-0 rounded-full border-4 border-green-200"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      transition={{ duration: 1, delay: 0.5 }}
                    />
                  </div>
                </div>

                {/* Success Message */}
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold text-gray-900">
                    Password Reset Complete!
                  </h3>
                  <p className="text-gray-600">
                    Your password has been successfully updated. You'll be
                    redirected to login in a few seconds.
                  </p>
                </div>

                {/* Countdown */}
                <div className="space-y-4">
                  <div className="flex justify-center">
                    <div className="relative w-16 h-16">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="32"
                          cy="32"
                          r="30"
                          stroke="#e5e7eb"
                          strokeWidth="4"
                          fill="none"
                        />
                        <motion.circle
                          cx="32"
                          cy="32"
                          r="30"
                          stroke="#10b981"
                          strokeWidth="4"
                          fill="none"
                          strokeLinecap="round"
                          initial={{ strokeDashoffset: 188.4 }}
                          animate={{ strokeDashoffset: 0 }}
                          transition={{ duration: 3, ease: "linear" }}
                          style={{ strokeDasharray: "188.4" }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold text-gray-700">
                          3s
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center w-full bg-gradient-to-r from-red-600 via-red-500 to-red-600 text-white py-2.5 rounded-xl font-semibold hover:shadow-xl focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-300 shadow-lg hover:shadow-red-200 group"
                  >
                    Go to Login Now
                    <FaArrowRight className="w-5 h-5 ml-2 transform group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Footer Note */}
          {!success && (
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500">
                Remember your password?{" "}
                <Link
                  to="/login"
                  className="text-red-600 hover:text-red-700 font-medium"
                >
                  Login here
                </Link>
              </p>
            </div>
          )}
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

export default ResetPassword;

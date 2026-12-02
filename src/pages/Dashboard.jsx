
import React, { useEffect, useMemo, useState } from "react";


import {
  Users,
  CalendarDays,
  Stethoscope,
  CheckCircle,
  Clock,
  ArrowUpRight,
  UserPlus,
  CalendarPlus,
  Activity,
  HeartPulse,
  Filter,
  RotateCcw,
} from "lucide-react";

import "./Dashboard.css";
import { getAppointments } from "../utils/appointmentStorage";

const PATIENT_KEY = "hospitalPatients";
const DOCTOR_KEY = "hospitalDoctorAvailability";

// Get today's date in local YYYY-MM-DD format
const getTodayKey = () => {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
};

// Display today's date in a readable format
const getTodayDateLabel = () => {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());
};

const readLocalStorage = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return [];
  }
};

const readAppointments = () => {
  try {
    const data = getAppointments();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Unable to load appointments:", error);
    return [];
  }
};

const getPatientName = (appointment) =>
  appointment?.patientName ||
  appointment?.patient ||
  appointment?.name ||
  appointment?.patientDetails?.name ||
  "N/A";

const getDoctorName = (appointment) =>
  appointment?.doctorName ||
  appointment?.doctor ||
  appointment?.doctor_name ||
  "Not Assigned";

const getAppointmentDate = (appointment) =>
  appointment?.appointmentDate ||
  appointment?.date ||
  appointment?.bookingDate ||
  "";

const getAppointmentTime = (appointment) =>
  appointment?.appointmentTime ||
  appointment?.time ||
  appointment?.bookingTime ||
  "";

const getAppointmentStatus = (appointment) =>
  String(appointment?.status || "Pending").trim();

const getDateKey = (value) => {
  if (!value) return "";

  const raw = String(value).trim();

  // YYYY-MM-DD
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

  if (isoMatch) {
    return `${isoMatch[1]}-${String(isoMatch[2]).padStart(
      2,
      "0"
    )}-${String(isoMatch[3]).padStart(2, "0")}`;
  }

  // DD-MM-YYYY, DD.MM.YYYY or DD/MM/YYYY
  const localMatch = raw.match(
    /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/
  );

  if (localMatch) {
    const day = Number(localMatch[1]);
    const month = Number(localMatch[2]);
    const year = Number(localMatch[3]);

    const parsed = new Date(year, month - 1, day);

    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return "";
    }

    return `${year}-${String(month).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;
  }

  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) return "";

  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, "0"),
    String(parsed.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatDate = (value) => {
  const dateKey = getDateKey(value);

  if (!dateKey) return "N/A";

  const [year, month, day] = dateKey.split("-");
  return `${day}.${month}.${year}`;
};

const formatTime = (value) => {
  if (!value) return "N/A";

  const raw = String(value).trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (!match) return raw;

  const hours = Number(match[1]);
  const minutes = match[2];

  if (hours > 23 || hours < 0) return raw;

  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;

  return `${displayHour}:${minutes} ${period}`;
};

const getStatusClass = (status) => {
  const normalized = String(status || "Pending").toLowerCase();

  if (normalized.includes("confirm")) return "confirmed";
  if (normalized.includes("complete")) return "completed";
  if (normalized.includes("cancel")) return "cancelled";
  if (normalized.includes("pending")) return "pending";

  return "pending";
};

const isConfirmed = (status) =>
  String(status || "").toLowerCase().includes("confirm");

const isPending = (status) =>
  String(status || "").toLowerCase().includes("pending");

export default function Dashboard() {
  const [today, setToday] = useState(getTodayKey);
  const [todayLabel, setTodayLabel] = useState(getTodayDateLabel);

  const [patients, setPatients] = useState(() =>
    readLocalStorage(PATIENT_KEY)
  );

  const [appointments, setAppointments] = useState(readAppointments);

  const [doctors, setDoctors] = useState(() =>
    readLocalStorage(DOCTOR_KEY)
  );

  // Date filter values
  const [dateFrom, setDateFrom] = useState(getTodayKey);
  const [dateTo, setDateTo] = useState(getTodayKey);

  // Applied date range
  const [appliedRange, setAppliedRange] = useState(() => {
    const currentDate = getTodayKey();

    return {
      from: currentDate,
      to: currentDate,
    };
  });

  const [dateError, setDateError] = useState("");

  // Keep today's displayed date updated
  useEffect(() => {
    const updateToday = () => {
      setToday(getTodayKey());
      setTodayLabel(getTodayDateLabel());
    };

    updateToday();

    const interval = window.setInterval(updateToday, 60000);

    return () => window.clearInterval(interval);
  }, []);

  // Load and refresh dashboard data
  useEffect(() => {
    const refreshData = () => {
      setAppointments(readAppointments());
      setPatients(readLocalStorage(PATIENT_KEY));
      setDoctors(readLocalStorage(DOCTOR_KEY));
    };

    refreshData();

    window.addEventListener("appointments-updated", refreshData);
    window.addEventListener("doctor-data-updated", refreshData);
    window.addEventListener("patients-updated", refreshData);
    window.addEventListener("hospital-data-updated", refreshData);
    window.addEventListener("storage", refreshData);
    window.addEventListener("focus", refreshData);

    return () => {
      window.removeEventListener("appointments-updated", refreshData);
      window.removeEventListener("doctor-data-updated", refreshData);
      window.removeEventListener("patients-updated", refreshData);
      window.removeEventListener("hospital-data-updated", refreshData);
      window.removeEventListener("storage", refreshData);
      window.removeEventListener("focus", refreshData);
    };
  }, []);

  // Apply date range
  const handleApplyFilter = () => {
    if (!dateFrom || !dateTo) {
      setDateError("Please select both From Date and To Date.");
      return;
    }

    if (dateFrom > dateTo) {
      setDateError("From Date cannot be later than To Date.");
      return;
    }

    setDateError("");

    setAppliedRange({
      from: dateFrom,
      to: dateTo,
    });
  };

  // Reset filter to today
  const handleResetFilter = () => {
    const currentDate = getTodayKey();

    setToday(currentDate);
    setTodayLabel(getTodayDateLabel());

    setDateFrom(currentDate);
    setDateTo(currentDate);

    setAppliedRange({
      from: currentDate,
      to: currentDate,
    });

    setDateError("");
  };

  // Filter appointments using the applied date range
  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((appointment) => {
        const appointmentDate = getDateKey(
          getAppointmentDate(appointment)
        );

        return (
          appointmentDate &&
          appointmentDate >= appliedRange.from &&
          appointmentDate <= appliedRange.to
        );
      })
      .sort((a, b) => {
        const dateA = getDateKey(getAppointmentDate(a));
        const dateB = getDateKey(getAppointmentDate(b));

        if (dateA !== dateB) {
          return dateB.localeCompare(dateA);
        }

        return String(getAppointmentTime(b)).localeCompare(
          String(getAppointmentTime(a))
        );
      });
  }, [appointments, appliedRange]);

  // Dashboard statistics
  const totalPatients = patients.length;

  const availableDoctors = doctors.filter((doctor) => {
    const status = String(
      doctor?.status || doctor?.availability || ""
    ).toLowerCase();

    return (
      status === "available" ||
      status === "true" ||
      doctor?.available === true
    );
  }).length;

  const totalAppointments = filteredAppointments.length;

  const confirmedAppointments = filteredAppointments.filter((item) =>
    isConfirmed(getAppointmentStatus(item))
  ).length;

  const pendingAppointments = filteredAppointments.filter((item) =>
    isPending(getAppointmentStatus(item))
  ).length;

  const recentAppointments = filteredAppointments.slice(0, 5);

  const rangeLabel =
    appliedRange.from === appliedRange.to
      ? formatDate(appliedRange.from)
      : `${formatDate(appliedRange.from)} - ${formatDate(
        appliedRange.to
      )}`;

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <h1>Welcome to Reception Dashboard</h1>

          <p>
            Manage patient appointments and monitor hospital activities.
          </p>

          {/* Today's Date */}
          <div className="dashboard-today-date">
            <CalendarDays size={18} />
            <span>Today: </span>
            <strong>{todayLabel}</strong>
          </div>
        </div>

        <div className="welcome-banner-icon">
          <HeartPulse size={42} />
        </div>
      </div>

      {/* Dashboard Statistics */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <Users />
          </div>

          <div>
            <p>Total Patients</p>
            <h2>{totalPatients}</h2>
            <span>Registered patients</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CalendarDays />
          </div>

          <div>
            <p>Appointments</p>
            <h2>{totalAppointments}</h2>
            <span>Selected date range</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Stethoscope />
          </div>

          <div>
            <p>Available Doctors</p>
            <h2>{availableDoctors}</h2>
            <span>Currently available</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle />
          </div>

          <div>
            <p>Confirmed</p>
            <h2>{confirmedAppointments}</h2>
            <span>Selected date range</span>
          </div>
        </div>
      </div>

      {/* Main Dashboard Sections */}
      <div className="dashboard-section">
        <div className="overview-grid">
          {/* Recent Appointments */}
          <div className="dashboard-panel recent-panel">
            <div className="appointments-heading">
              <div>
                <h2>Appointments</h2>
                <p>
                  Appointments based on the selected date range
                </p>
              </div>

              <div className="appointment-heading-actions">
                <Filter size={17} />
                <span>{totalAppointments} Records</span>
              </div>
            </div>

            {/* Date Range Filter */}
            <div className="date-range-filter">
              <div className="date-range-field">
                <label htmlFor="appointment-from-date">
                  From Date
                </label>

                <input
                  id="appointment-from-date"
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(event) => {
                    setDateFrom(event.target.value);
                    setDateError("");
                  }}
                />
              </div>

              <div className="date-range-field">
                <label htmlFor="appointment-to-date">
                  To Date
                </label>

                <input
                  id="appointment-to-date"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(event) => {
                    setDateTo(event.target.value);
                    setDateError("");
                  }}
                />
              </div>

              <button
                type="button"
                className="date-filter-button"
                onClick={handleApplyFilter}
              >
                <Filter size={16} />
                Apply Filter
              </button>

              <button
                type="button"
                className="date-reset-button"
                onClick={handleResetFilter}
              >
                <RotateCcw size={16} />
                Reset
              </button>
            </div>

            {dateError && (
              <p className="date-filter-error">{dateError}</p>
            )}

            <div className="appointment-period-info">
              <CalendarDays size={15} />
              <span>
                Showing appointments: <strong>{rangeLabel}</strong>
              </span>
            </div>

            <div className="dashboard-table-wrapper">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Patient Name</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentAppointments.length > 0 ? (
                    recentAppointments.map((appointment, index) => {
                      const status = getAppointmentStatus(appointment);

                      return (
                        <tr
                          key={
                            appointment.id ||
                            appointment.appointmentId ||
                            index
                          }
                        >
                          <td>
                            <div className="patient-cell">
                              <div className="patient-avatar">
                                {getPatientName(appointment)
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <span>
                                {getPatientName(appointment)}
                              </span>
                            </div>
                          </td>

                          <td>{getDoctorName(appointment)}</td>

                          <td className="date-cell">
                            {formatDate(
                              getAppointmentDate(appointment)
                            )}
                          </td>

                          <td>
                            {formatTime(
                              getAppointmentTime(appointment)
                            )}
                          </td>

                          <td>
                            <span
                              className={`status-badge ${getStatusClass(
                                status
                              )}`}
                            >
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="empty-table">
                        No appointments found for the selected date range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalAppointments > 5 && (
              <div className="appointment-more">
                Showing 5 of {totalAppointments} appointments.
              </div>
            )}
          </div>

          {/* Hospital Activity */}
          <div className="dashboard-panel schedule-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Hospital Activity</h2>
                <p>Appointment summary for selected dates</p>
              </div>

              <Activity size={22} />
            </div>

            <div className="schedule-list">
              <div className="schedule-item">
                <div className="schedule-icon confirmed-icon">
                  <CheckCircle size={19} />
                </div>

                <div className="schedule-details">
                  <h4>Confirmed Appointments</h4>
                  <p>Appointments confirmed</p>
                </div>

                <strong>{confirmedAppointments}</strong>
              </div>

              <div className="schedule-item">
                <div className="schedule-icon pending-icon">
                  <Clock size={19} />
                </div>

                <div className="schedule-details">
                  <h4>Pending Appointments</h4>
                  <p>Awaiting confirmation</p>
                </div>

                <strong>{pendingAppointments}</strong>
              </div>

              <div className="schedule-item">
                <div className="schedule-icon total-icon">
                  <CalendarDays size={19} />
                </div>

                <div className="schedule-details">
                  <h4>Total Appointments</h4>
                  <p>Within selected date range</p>
                </div>

                <strong>{totalAppointments}</strong>
              </div>
            </div>

            <div className="activity-summary">
              <h3>Selected Date Range</h3>
              <p>{rangeLabel}</p>
            </div>
          </div>
        </div>
      </div>


    </div>
  );
}

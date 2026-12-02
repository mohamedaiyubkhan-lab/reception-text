
import React, { useEffect, useState } from "react";

import {
  CalendarDays,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Clock,
  CheckCircle,
  AlertCircle,
  Stethoscope,
  CalendarCheck,
  Phone,
  Ticket,
  UserRound,
} from "lucide-react";

import "./Appointments.css";

import {
  getAppointments,
  saveAppointments,
  generateAppointmentToken,
  normalizeAppointmentTokens,
} from "../utils/appointmentStorage";

const APPOINTMENT_KEY = "hospital_appointments";
const PATIENT_KEY = "hospitalPatients";
const DOCTOR_KEY = "hospitalDoctorAvailability";

const defaultDoctors = [
  {
    id: 1,
    name: "Dr. Rajesh Kumar",
    department: "Cardiology",
    hours: "09:00 AM - 05:00 PM",
    available: true,
  },
  {
    id: 2,
    name: "Dr. Priya Sharma",
    department: "General Medicine",
    hours: "10:00 AM - 06:00 PM",
    available: true,
  },
  {
    id: 3,
    name: "Dr. Amit Singh",
    department: "Orthopedics",
    hours: "09:00 AM - 04:00 PM",
    available: false,
  },
  {
    id: 4,
    name: "Dr. Sneha Reddy",
    department: "Gynecology",
    hours: "11:00 AM - 07:00 PM",
    available: true,
  },
];

const emptyForm = {
  patient: "",
  patientId: "",
  phone: "",
  doctor: "",
  department: "",
  date: "",
  time: "",
  reason: "",
  status: "Pending",
};

const loadArray = (key, fallback = []) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "null");

    if (Array.isArray(parsed)) return parsed;

    // Support older object-wrapped storage formats.
    if (Array.isArray(parsed?.data)) return parsed.data;
    if (Array.isArray(parsed?.patients)) return parsed.patients;
    if (Array.isArray(parsed?.doctors)) return parsed.doctors;

    return fallback;
  } catch (error) {
    console.error(`Unable to load ${key}:`, error);
    return fallback;
  }
};

const getLocalDate = () => {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
};

const getAppointmentDate = (appointment) =>
  appointment?.appointmentDate ||
  appointment?.date ||
  appointment?.bookingDate ||
  "";

const getAppointmentTime = (appointment) =>
  appointment?.appointmentTime ||
  appointment?.time ||
  "";

const getAppointmentStatus = (appointment) => {
  const status =
    appointment?.status ??
    appointment?.appointmentStatus ??
    appointment?.bookingStatus ??
    "Pending";

  const normalized = String(status).trim().toLowerCase();

  const statusMap = {
    pending: "Pending",
    scheduled: "Pending",
    booked: "Pending",
    waiting: "Pending",
    awaiting: "Pending",
    "awaiting confirmation": "Pending",
    "pending confirmation": "Pending",
    confirmed: "Confirmed",
    completed: "Completed",
    cancelled: "Cancelled",
    canceled: "Cancelled",
  };

  return statusMap[normalized] || "Pending";
};

const getPatientSource = (patient) =>
  patient?.patientDetails ||
  patient?.patientInfo ||
  patient?.personalDetails ||
  {};

const getPatientName = (patient) => {
  const details = getPatientSource(patient);

  return (
    patient?.name ||
    patient?.patientName ||
    patient?.patient ||
    details.name ||
    details.patientName ||
    ""
  );
};

const getPatientId = (patient) => {
  const details = getPatientSource(patient);

  return (
    patient?.patientId ||
    patient?.patient_id ||
    patient?.registrationId ||
    details.patientId ||
    details.patient_id ||
    details.registrationId ||
    patient?.id ||
    details.id ||
    ""
  );
};

const getPatientKey = (patient) =>
  String(getPatientId(patient) || getPatientName(patient));

const getPatientDetails = (patient) => {
  const details = getPatientSource(patient);

  return {
    patientId: getPatientId(patient),

    age:
      patient?.age ||
      patient?.patientAge ||
      details.age ||
      "",

    gender:
      patient?.gender ||
      patient?.patientGender ||
      details.gender ||
      "",

    phone:
      patient?.phone ||
      patient?.mobile ||
      patient?.mobileNumber ||
      patient?.phoneNumber ||
      patient?.contactNumber ||
      details.phone ||
      details.mobile ||
      details.mobileNumber ||
      details.phoneNumber ||
      details.contactNumber ||
      "",

    email:
      patient?.email ||
      patient?.patientEmail ||
      patient?.emailAddress ||
      details.email ||
      details.patientEmail ||
      "",

    bloodGroup:
      patient?.bloodGroup ||
      patient?.bloodType ||
      patient?.patientBloodGroup ||
      details.bloodGroup ||
      details.bloodType ||
      "",

    address:
      patient?.address ||
      patient?.patientAddress ||
      patient?.fullAddress ||
      details.address ||
      details.patientAddress ||
      "",
  };
};

const isDoctorAvailable = (doctor) =>
  doctor?.available === true ||
  String(doctor?.available).toLowerCase() === "true";

function Appointments() {
  const [appointments, setAppointments] = useState(() =>
    normalizeAppointmentTokens(getAppointments())
  );

  const [patients, setPatients] = useState(() =>
    loadArray(PATIENT_KEY)
  );

  const [doctors, setDoctors] = useState(() =>
    loadArray(DOCTOR_KEY, defaultDoctors)
  );

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const today = getLocalDate();

  // Always refresh from the latest LocalStorage data.
  const refreshAppointments = () => {
    try {
      const latest = normalizeAppointmentTokens(getAppointments());
      setAppointments(latest);
    } catch (error) {
      console.error("Unable to refresh appointments:", error);
    }
  };

  const refreshPatients = () => {
    setPatients(loadArray(PATIENT_KEY));
  };

  const refreshDoctors = () => {
    setDoctors(loadArray(DOCTOR_KEY, defaultDoctors));
  };

  // Save through the shared appointment storage utility.
  const updateAppointmentStorage = (updated) => {
    try {
      const saved = saveAppointments(updated);
      setAppointments(saved);
      return true;
    } catch (error) {
      console.error("Appointment save failed:", error);
      alert("Unable to save appointment. Please try again.");
      return false;
    }
  };

  // Initial load.
  useEffect(() => {
    refreshAppointments();
    refreshPatients();
    refreshDoctors();
  }, []);

  // Keep this page synchronized with other HMS modules.
  useEffect(() => {
    const handleAppointmentUpdate = () => refreshAppointments();
    const handlePatientUpdate = () => refreshPatients();
    const handleDoctorUpdate = () => refreshDoctors();

    const handleStorage = (event) => {
      if (!event || event.key === null || event.key === APPOINTMENT_KEY) {
        refreshAppointments();
      }

      if (!event || event.key === null || event.key === PATIENT_KEY) {
        refreshPatients();
      }

      if (!event || event.key === null || event.key === DOCTOR_KEY) {
        refreshDoctors();
      }
    };

    window.addEventListener(
      "appointments-updated",
      handleAppointmentUpdate
    );
    window.addEventListener(
      "hospital-data-updated",
      handleAppointmentUpdate
    );
    window.addEventListener(
      "patients-updated",
      handlePatientUpdate
    );
    window.addEventListener(
      "doctors-updated",
      handleDoctorUpdate
    );
    window.addEventListener(
      "doctor-data-updated",
      handleDoctorUpdate
    );

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleAppointmentUpdate);
    window.addEventListener("focus", handlePatientUpdate);
    window.addEventListener("focus", handleDoctorUpdate);
    window.addEventListener("pageshow", handleAppointmentUpdate);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshAppointments();
        refreshPatients();
        refreshDoctors();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener(
        "appointments-updated",
        handleAppointmentUpdate
      );
      window.removeEventListener(
        "hospital-data-updated",
        handleAppointmentUpdate
      );
      window.removeEventListener(
        "patients-updated",
        handlePatientUpdate
      );
      window.removeEventListener(
        "doctors-updated",
        handleDoctorUpdate
      );
      window.removeEventListener(
        "doctor-data-updated",
        handleDoctorUpdate
      );

      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleAppointmentUpdate);
      window.removeEventListener("focus", handlePatientUpdate);
      window.removeEventListener("focus", handleDoctorUpdate);
      window.removeEventListener("pageshow", handleAppointmentUpdate);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, []);

  // Persist doctor availability.
  useEffect(() => {
    try {
      localStorage.setItem(DOCTOR_KEY, JSON.stringify(doctors));
    } catch (error) {
      console.error("Unable to save doctor availability:", error);
    }
  }, [doctors]);

  // Appointment statistics.
  const todayCount = appointments.filter(
    (item) => getAppointmentDate(item) === today
  ).length;

  const confirmedCount = appointments.filter(
    (item) => getAppointmentStatus(item) === "Confirmed"
  ).length;

  const pendingCount = appointments.filter(
    (item) => getAppointmentStatus(item) === "Pending"
  ).length;

  const completedCount = appointments.filter(
    (item) => getAppointmentStatus(item) === "Completed"
  ).length;

  // Open new appointment form.
  const openAddModal = () => {
    refreshPatients();

    setForm({
      ...emptyForm,
      date: today,
    });

    setEditId(null);
    setShowModal(true);
  };

  // Open existing appointment for editing.
  const openEditModal = (item) => {
    const matchedPatient = patients.find((patient) => {
      const patientId = getPatientId(patient);
      const appointmentPatientId = item.patientId;

      return (
        (patientId &&
          appointmentPatientId &&
          String(patientId) === String(appointmentPatientId)) ||
        getPatientName(patient) ===
        (item.patient || item.patientName)
      );
    });

    const patientDetails = matchedPatient
      ? getPatientDetails(matchedPatient)
      : {};

    setForm({
      patient: item.patient || item.patientName || "",
      patientId:
        item.patientId ||
        patientDetails.patientId ||
        "",
      phone:
        item.phone ||
        patientDetails.phone ||
        "",
      doctor: item.doctor || item.doctorName || "",
      department: item.department || "",
      date: getAppointmentDate(item),
      time: getAppointmentTime(item),
      reason: item.reason || "",
      status: getAppointmentStatus(item),
    });

    setEditId(item.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
    setForm(emptyForm);
  };

  // Handle all form fields.
  const handleChange = (event) => {
    const { name, value } = event.target;

    // Patient selection uses the patient ID to avoid name collisions.
    if (name === "patient") {
      const selectedPatient = patients.find(
        (patient) => getPatientKey(patient) === value
      );

      if (!selectedPatient) {
        setForm((previous) => ({
          ...previous,
          patient: "",
          patientId: "",
          phone: "",
        }));
        return;
      }

      const details = getPatientDetails(selectedPatient);

      setForm((previous) => ({
        ...previous,
        patient: getPatientName(selectedPatient),
        patientId: details.patientId,
        phone: details.phone,
      }));

      return;
    }

    // Selecting a doctor fills the department automatically.
    if (name === "doctor") {
      const selectedDoctor = doctors.find(
        (doctor) => doctor.name === value
      );

      setForm((previous) => ({
        ...previous,
        doctor: value,
        department: selectedDoctor?.department || "",
      }));

      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Find the appointment currently being edited.
  const existingEditedAppointment = appointments.find(
    (item) => String(item.id) === String(editId)
  );

  // Preview the token for the selected appointment date.
  const previewToken = (() => {
    if (!form.date) return "Select appointment date";

    const latestAppointments = normalizeAppointmentTokens(
      getAppointments()
    );

    const latestEditedAppointment = latestAppointments.find(
      (item) => String(item.id) === String(editId)
    );

    if (
      latestEditedAppointment &&
      getAppointmentDate(latestEditedAppointment) === form.date
    ) {
      return (
        latestEditedAppointment.tokenNumber ||
        latestEditedAppointment.token ||
        generateAppointmentToken(
          latestAppointments,
          form.date,
          editId
        )
      );
    }

    return generateAppointmentToken(
      latestAppointments,
      form.date,
      editId
    );
  })();

  // Save a new appointment or update an existing one.
  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !form.patient ||
      !form.patientId ||
      !form.phone ||
      !form.doctor ||
      !form.date ||
      !form.time
    ) {
      alert("Please select a patient and fill in all required fields.");
      return;
    }

    const selectedPatient = patients.find(
      (patient) =>
        String(getPatientId(patient)) === String(form.patientId)
    );

    if (!selectedPatient) {
      alert(
        "Selected patient was not found. Please refresh the patient list."
      );
      return;
    }

    const selectedDoctor = doctors.find(
      (doctor) => doctor.name === form.doctor
    );

    if (!selectedDoctor) {
      alert("Please select a valid doctor.");
      return;
    }

    // Read the latest records before writing to avoid stale state.
    const latestAppointments = normalizeAppointmentTokens(
      getAppointments()
    );

    const existingAppointment = latestAppointments.find(
      (item) => String(item.id) === String(editId)
    );

    // Prevent selecting an unavailable doctor for a new booking
    // or when changing the doctor on an existing booking.
    const previousDoctor =
      existingAppointment?.doctor ||
      existingAppointment?.doctorName ||
      "";

    if (
      !isDoctorAvailable(selectedDoctor) &&
      previousDoctor !== form.doctor
    ) {
      alert("This doctor is currently unavailable.");
      return;
    }

    const patientDetails = getPatientDetails(selectedPatient);
    const actualPatientId = patientDetails.patientId;

    if (!actualPatientId) {
      alert(
        "Patient ID is missing from the patient registration record. Please update the patient record first."
      );
      return;
    }

    // Preserve the token when the appointment date is unchanged.
    let tokenNumber;

    if (
      existingAppointment &&
      getAppointmentDate(existingAppointment) === form.date
    ) {
      tokenNumber =
        existingAppointment.tokenNumber ||
        existingAppointment.token ||
        generateAppointmentToken(
          latestAppointments,
          form.date,
          editId
        );
    } else {
      tokenNumber = generateAppointmentToken(
        latestAppointments,
        form.date,
        editId
      );
    }

    const appointmentId =
      editId !== null && editId !== undefined
        ? editId
        : `APT-${Date.now()}`;

    const now = new Date().toISOString();

    const finalStatus = form.status || "Pending";

    const appointmentData = {
      ...(existingAppointment || {}),
      ...form,

      id: appointmentId,

      patient: form.patient,
      patientName: form.patient,
      patientId: actualPatientId,

      age: patientDetails.age,
      gender: patientDetails.gender,

      phone: patientDetails.phone || form.phone,
      email: patientDetails.email,
      bloodGroup: patientDetails.bloodGroup,
      address: patientDetails.address,

      patientEmail: patientDetails.email,
      patientBloodGroup: patientDetails.bloodGroup,
      patientAddress: patientDetails.address,

      doctor: form.doctor,
      doctorName: form.doctor,
      department: selectedDoctor.department || form.department,

      // Keep both old and new date/time property names.
      date: form.date,
      appointmentDate: form.date,
      bookingDate: form.date,
      time: form.time,
      appointmentTime: form.time,

      // Keep status fields synchronized for all HMS modules.
      status: finalStatus,
      appointmentStatus: finalStatus,
      bookingStatus: finalStatus,

      tokenNumber,
      token: tokenNumber,

      updatedAt: now,
      createdAt: existingAppointment?.createdAt || now,
    };

    let updatedAppointments;

    if (editId !== null && editId !== undefined) {
      updatedAppointments = latestAppointments.map((item) =>
        String(item.id) === String(editId)
          ? appointmentData
          : item
      );
    } else {
      updatedAppointments = [
        appointmentData,
        ...latestAppointments,
      ];
    }

    const saved = updateAppointmentStorage(updatedAppointments);

    if (!saved) return;

    closeModal();

    alert(
      `Appointment saved successfully!\nPatient ID: ${actualPatientId}\nToken Number: ${tokenNumber}`
    );
  };

  // Delete appointment.
  const deleteAppointment = (id) => {
    if (!window.confirm("Are you sure you want to delete this appointment?")) {
      return;
    }

    try {
      const latestAppointments = getAppointments();

      const updated = latestAppointments.filter(
        (item) => String(item.id) !== String(id)
      );

      updateAppointmentStorage(updated);
    } catch (error) {
      console.error("Unable to delete appointment:", error);
      alert("Unable to delete appointment. Please try again.");
    }
  };

  // Update appointment status and synchronize all status aliases.
  const updateStatus = (id, status) => {
    try {
      const latestAppointments = getAppointments();

      const updated = latestAppointments.map((item) =>
        String(item.id) === String(id)
          ? {
            ...item,
            status,
            appointmentStatus: status,
            bookingStatus: status,
            updatedAt: new Date().toISOString(),
          }
          : item
      );

      updateAppointmentStorage(updated);
    } catch (error) {
      console.error("Unable to update appointment status:", error);
      alert("Unable to update appointment status.");
    }
  };

  // Search appointment records.
  const query = search.trim().toLowerCase();

  const filteredAppointments = appointments.filter((item) => {
    const searchableValues = [
      item.patient,
      item.patientName,
      item.patientId,
      item.phone,
      item.doctor,
      item.doctorName,
      item.department,
      item.id,
      item.tokenNumber,
      item.token,
      getAppointmentDate(item),
      getAppointmentStatus(item),
    ];

    return searchableValues.some((value) =>
      String(value || "").toLowerCase().includes(query)
    );
  });

  const stats = [
    {
      title: "Total Appointments",
      value: appointments.length,
      subtitle: "All bookings",
      icon: CalendarDays,
      color: "blue",
    },
    {
      title: "Today's Appointments",
      value: todayCount,
      subtitle: "Scheduled today",
      icon: CalendarCheck,
      color: "purple",
    },
    {
      title: "Confirmed",
      value: confirmedCount,
      subtitle: "Confirmed bookings",
      icon: CheckCircle,
      color: "green",
    },
    {
      title: "Pending",
      value: pendingCount,
      subtitle: "Awaiting confirmation",
      icon: AlertCircle,
      color: "orange",
    },
  ];

  return (
    <div className="appointment-page">
      {/* Page Heading */}
      <div className="appointment-page-heading">
        <div>
          <span className="appointment-eyebrow">
            HOSPITAL MANAGEMENT / APPOINTMENTS
          </span>

          <h1>Appointment Management</h1>

          <p>Schedule and manage patient appointments.</p>
        </div>

        <button
          type="button"
          className="add-appointment-btn"
          onClick={openAddModal}
        >
          <Plus size={19} />
          Book Appointment
        </button>
      </div>

      {/* Statistics */}
      <div className="appointment-stats-grid">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className={`appointment-stat-card ${item.color}`}
              key={item.title}
            >
              <div className="appointment-stat-icon">
                <Icon size={23} />
              </div>

              <div>
                <span>{item.title}</span>
                <h2>{item.value}</h2>
                <small>{item.subtitle}</small>
              </div>
            </div>
          );
        })}
      </div>

      {/* Doctor Availability */}
      <div className="doctor-availability-panel">
        <div className="appointment-panel-heading">
          <div>
            <h3>Doctor Availability</h3>
            <p>Current doctor availability status</p>
          </div>

          <Stethoscope size={23} />
        </div>

        <div className="availability-list">
          {doctors.length === 0 ? (
            <p>No doctors available.</p>
          ) : (
            doctors.map((doctor, index) => {
              const available = isDoctorAvailable(doctor);

              return (
                <div
                  className="availability-item"
                  key={doctor.id || doctor.name || index}
                >
                  <div className="availability-doctor-icon">
                    <Stethoscope size={19} />
                  </div>

                  <div className="availability-doctor-info">
                    <strong>{doctor.name}</strong>
                    <span>{doctor.department}</span>
                    <small>
                      {doctor.hours || "Schedule not set"}
                    </small>
                  </div>

                  <span
                    className={`doctor-availability-status ${available ? "available" : "unavailable"
                      }`}
                  >
                    {available ? "Available" : "Unavailable"}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Appointment Table */}
      <div className="appointment-table-panel">
        <div className="appointment-table-heading">
          <div>
            <h3>All Appointments</h3>
            <p>Manage patient appointment records and tokens</p>
          </div>

          <div className="appointment-search">
            <Search size={18} />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search patient, patient ID, doctor or token..."
            />
          </div>
        </div>

        <div className="appointment-table-wrapper">
          <table className="appointment-table">
            <thead>
              <tr>
                <th>Appointment ID</th>
                <th>Token Number</th>
                <th>Patient ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date &amp; Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="appointment-empty">
                      <CalendarDays size={42} />

                      <h3>No Appointments Found</h3>

                      <p>
                        {search
                          ? "Try another search."
                          : "Book your first appointment."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((item, index) => {
                  const status = getAppointmentStatus(item);
                  const patientName =
                    item.patient || item.patientName || "Patient";
                  const appointmentDate = getAppointmentDate(item);
                  const appointmentTime = getAppointmentTime(item);

                  return (
                    <tr key={item.id || index}>
                      <td>
                        <span className="appointment-id">
                          {item.id || "—"}
                        </span>
                      </td>

                      <td>
                        <span className="appointment-token">
                          <Ticket size={15} />
                          {item.tokenNumber || item.token || "—"}
                        </span>
                      </td>

                      <td>
                        <strong>{item.patientId || "—"}</strong>
                      </td>

                      <td>
                        <div className="appointment-patient">
                          <div className="appointment-avatar">
                            {patientName.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <strong>{patientName}</strong>

                            <small>
                              <Phone size={12} />
                              {item.phone || "—"}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="appointment-doctor">
                          <strong>
                            {item.doctor || item.doctorName || "—"}
                          </strong>

                          <small>{item.department || "—"}</small>
                        </div>
                      </td>

                      <td>
                        <div className="appointment-date">
                          <span>
                            <CalendarDays size={14} />
                            {appointmentDate || "—"}
                          </span>

                          <small>
                            <Clock size={13} />
                            {appointmentTime || "—"}
                          </small>
                        </div>
                      </td>

                      <td>
                        <select
                          className={`appointment-status-select ${status.toLowerCase()}`}
                          value={status}
                          onChange={(event) =>
                            updateStatus(item.id, event.target.value)
                          }
                          aria-label={`Update status for appointment ${item.id}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      <td>
                        <div className="appointment-actions">
                          <button
                            type="button"
                            className="appointment-edit-btn"
                            title="Edit appointment"
                            onClick={() => openEditModal(item)}
                          >
                            <Edit size={16} />
                          </button>

                          <button
                            type="button"
                            className="appointment-delete-btn"
                            title="Delete appointment"
                            onClick={() => deleteAppointment(item.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="appointment-table-footer">
          Showing {filteredAppointments.length} of{" "}
          {appointments.length} appointments

          <span>{completedCount} completed</span>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="appointment-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="appointment-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="appointment-modal-heading">
              <div className="appointment-modal-icon">
                <CalendarDays size={23} />
              </div>

              <div>
                <h2>
                  {editId !== null
                    ? "Edit Appointment"
                    : "Book New Appointment"}
                </h2>

                <p>Enter the patient and appointment details.</p>
              </div>

              <button
                type="button"
                className="appointment-close-btn"
                onClick={closeModal}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="appointment-form-grid">
                {/* Token Preview */}
                <div className="appointment-token-preview full">
                  <div className="appointment-token-preview-icon">
                    <Ticket size={23} />
                  </div>

                  <div>
                    <small>APPOINTMENT TOKEN NUMBER</small>
                    <strong>{previewToken}</strong>

                    <span>
                      {form.date
                        ? `Appointment date: ${form.date}`
                        : "Select a date to generate token"}
                    </span>
                  </div>
                </div>

                {/* Patient Name */}
                <div className="appointment-form-group full">
                  <label>Patient Name *</label>

                  <select
                    name="patient"
                    value={
                      patients.some(
                        (patient) =>
                          getPatientKey(patient) ===
                          String(form.patientId)
                      )
                        ? String(form.patientId)
                        : ""
                    }
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select patient</option>

                    {patients.map((patient, index) => {
                      const name = getPatientName(patient);
                      const patientId = getPatientId(patient);
                      const patientKey = getPatientKey(patient);

                      return name && patientId ? (
                        <option
                          key={patientKey || index}
                          value={patientKey}
                        >
                          {name} ({patientId})
                        </option>
                      ) : null;
                    })}
                  </select>

                  {patients.length === 0 && (
                    <small className="appointment-form-hint">
                      No registered patients. Register a patient first.
                    </small>
                  )}
                </div>

                {/* Patient ID */}
                <div className="appointment-form-group">
                  <label>Patient ID *</label>

                  <div className="appointment-patient-id-field">
                    <UserRound size={17} />

                    <input
                      type="text"
                      name="patientId"
                      value={form.patientId}
                      placeholder="Automatically filled"
                      readOnly
                      required
                    />
                  </div>

                  <small className="appointment-form-hint">
                    Automatically filled from patient registration.
                  </small>
                </div>

                {/* Phone Number */}
                <div className="appointment-form-group">
                  <label>Phone Number *</label>

                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Patient phone number"
                    required
                  />
                </div>

                {/* Doctor */}
                <div className="appointment-form-group">
                  <label>Doctor *</label>

                  <select
                    name="doctor"
                    value={form.doctor}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select doctor</option>

                    {doctors.map((doctor, index) => {
                      const available = isDoctorAvailable(doctor);

                      return (
                        <option
                          key={doctor.id || doctor.name || index}
                          value={doctor.name}
                          disabled={
                            !available && doctor.name !== form.doctor
                          }
                        >
                          {doctor.name}
                          {!available ? " (Unavailable)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Department */}
                <div className="appointment-form-group">
                  <label>Department</label>

                  <input
                    name="department"
                    value={form.department}
                    placeholder="Department"
                    readOnly
                  />
                </div>

                {/* Appointment Date */}
                <div className="appointment-form-group">
                  <label>Appointment Date *</label>

                  <input
                    type="date"
                    name="date"
                    min={
                      editId !== null && form.date < today
                        ? form.date
                        : today
                    }
                    value={form.date}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Appointment Time */}
                <div className="appointment-form-group">
                  <label>Appointment Time *</label>

                  <input
                    type="time"
                    name="time"
                    value={form.time}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Reason */}
                <div className="appointment-form-group full">
                  <label>Reason for Visit</label>

                  <textarea
                    name="reason"
                    value={form.reason}
                    onChange={handleChange}
                    placeholder="Enter reason for appointment"
                    rows="3"
                  />
                </div>

                {/* Status */}
                <div className="appointment-form-group full">
                  <label>Appointment Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="appointment-modal-actions">
                <button
                  type="button"
                  className="appointment-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="appointment-save-btn"
                  disabled={patients.length === 0}
                >
                  <CalendarCheck size={17} />

                  {editId !== null
                    ? "Update Appointment"
                    : "Save Appointment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Appointments;

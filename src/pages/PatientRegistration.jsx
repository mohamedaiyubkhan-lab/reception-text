
import React, { useEffect, useState } from "react";

import {
  Users,
  UserPlus,
  Search,
  Edit,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  CalendarDays,
  User,
  Venus,
  Mars,
  ClipboardList,
  Clock,
  Droplets,
} from "lucide-react";

import "./PatientRegistration.css";

const STORAGE_KEY = "hospitalPatients";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const emptyForm = {
  name: "",
  age: "",
  gender: "Male",
  bloodGroup: "",
  phone: "",
  email: "",
  address: "",
};

// Read patients safely from LocalStorage.
function loadPatients() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to read patient records:", error);
    return [];
  }
}

// Generate local registration date and time.
function getLocalDateTime() {
  const now = new Date();

  const registrationDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const registrationTime = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return {
    registeredAt: now.toISOString(),
    registrationDate,
    registrationTime,
  };
}

// Format registration date.
function formatRegistrationDate(patient) {
  const value =
    patient.registrationDate ||
    patient.registeredAt;

  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Get registration time.
function getRegistrationTime(patient) {
  if (patient.registrationTime) {
    return patient.registrationTime;
  }

  if (patient.registeredAt) {
    const date = new Date(patient.registeredAt);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }
  }

  return "Not available";
}

function PatientRegistration() {
  const [patients, setPatients] = useState(loadPatients);

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Refresh records when another module or browser tab updates them.
  useEffect(() => {
    const refreshPatients = () => {
      const latestPatients = loadPatients();

      setPatients((currentPatients) => {
        // Avoid unnecessary state changes and update loops.
        if (
          JSON.stringify(currentPatients) ===
          JSON.stringify(latestPatients)
        ) {
          return currentPatients;
        }

        return latestPatients;
      });
    };

    window.addEventListener("patients-updated", refreshPatients);
    window.addEventListener("hospital-data-updated", refreshPatients);
    window.addEventListener("storage", refreshPatients);
    window.addEventListener("focus", refreshPatients);

    return () => {
      window.removeEventListener("patients-updated", refreshPatients);
      window.removeEventListener("hospital-data-updated", refreshPatients);
      window.removeEventListener("storage", refreshPatients);
      window.removeEventListener("focus", refreshPatients);
    };
  }, []);

  // Notify other hospital modules after patient records change.
  const notifyPatientUpdate = (updatedPatients) => {
    window.dispatchEvent(
      new CustomEvent("patients-updated", {
        detail: updatedPatients,
      })
    );

    window.dispatchEvent(
      new CustomEvent("hospital-data-updated")
    );
  };

  // Open new patient form.
  const openAddModal = () => {
    setForm({ ...emptyForm });
    setEditId(null);
    setShowModal(true);
  };

  // Open edit form.
  const openEditModal = (patient) => {
    setForm({
      name: patient.name || "",
      age: patient.age || "",
      gender: patient.gender || "Male",
      bloodGroup:
        patient.bloodGroup ||
        patient.bloodType ||
        "",
      phone: patient.phone || "",
      email: patient.email || "",
      address: patient.address || "",
    });

    setEditId(patient.id);
    setShowModal(true);
  };

  // Close form.
  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
    setForm({ ...emptyForm });
  };

  // Handle form inputs.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Save new patient or update existing patient.
  const handleSubmit = (e) => {
    e.preventDefault();

    const patientName = form.name.trim();
    const patientPhone = form.phone.trim();
    const patientAge = Number(form.age);

    if (!patientName || !form.age || !patientPhone) {
      alert("Please enter patient name, age and phone number.");
      return;
    }

    if (
      !Number.isInteger(patientAge) ||
      patientAge < 0 ||
      patientAge > 120
    ) {
      alert("Please enter a valid age between 0 and 120.");
      return;
    }

    if (!/^\d{10}$/.test(patientPhone)) {
      alert("Please enter a valid 10-digit phone number.");
      return;
    }

    const normalizedForm = {
      ...form,
      name: patientName,
      age: String(patientAge),
      gender: form.gender,
      bloodGroup: form.bloodGroup,
      phone: patientPhone,
      email: form.email.trim(),
      address: form.address.trim(),
    };

    try {
      // Always read the latest stored records before modifying them.
      const currentPatients = loadPatients();

      let updatedPatients;

      if (editId !== null) {
        const patientExists = currentPatients.some(
          (patient) => patient.id === editId
        );

        if (!patientExists) {
          alert(
            "This patient record was not found. Please refresh and try again."
          );
          setPatients(currentPatients);
          return;
        }

        updatedPatients = currentPatients.map((patient) =>
          patient.id === editId
            ? {
              ...patient,
              ...normalizedForm,

              // Preserve original registration details.
              registeredAt: patient.registeredAt,
              registrationDate: patient.registrationDate,
              registrationTime: patient.registrationTime,
            }
            : patient
        );
      } else {
        const registrationDetails = getLocalDateTime();

        const newPatient = {
          id: `PAT-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 7)}`,
          ...normalizedForm,
          ...registrationDetails,
        };

        updatedPatients = [
          newPatient,
          ...currentPatients,
        ];
      }

      // Save to LocalStorage before updating the screen.
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedPatients)
      );

      // Confirm that the saved records can be read back.
      const savedPatients = loadPatients();

      if (
        savedPatients.length !== updatedPatients.length ||
        !savedPatients.some(
          (patient) => patient.id === (
            editId !== null
              ? editId
              : updatedPatients[0].id
          )
        )
      ) {
        throw new Error("Patient verification failed.");
      }

      setPatients(savedPatients);

      // Inform Doctor, Pharmacy and other modules.
      notifyPatientUpdate(savedPatients);

      closeModal();

      alert(
        editId !== null
          ? "Patient details updated successfully!"
          : "Patient registered successfully!"
      );
    } catch (error) {
      console.error("Patient save error:", error);

      alert(
        "Unable to save patient details. Please check browser storage and try again."
      );
    }
  };

  // Delete patient.
  const deletePatient = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this patient?"
    );

    if (!confirmed) return;

    try {
      const currentPatients = loadPatients();

      const updatedPatients = currentPatients.filter(
        (patient) => patient.id !== id
      );

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedPatients)
      );

      setPatients(updatedPatients);

      notifyPatientUpdate(updatedPatients);

      alert("Patient deleted successfully!");
    } catch (error) {
      console.error("Patient delete error:", error);
      alert("Unable to delete patient. Please try again.");
    }
  };

  // Search patients.
  const normalizedSearch = search.trim().toLowerCase();

  const filteredPatients = patients.filter((patient) => {
    return (
      (patient.name || "")
        .toLowerCase()
        .includes(normalizedSearch) ||

      String(patient.id || "")
        .toLowerCase()
        .includes(normalizedSearch) ||

      String(patient.phone || "")
        .toLowerCase()
        .includes(normalizedSearch) ||

      String(
        patient.bloodGroup ||
        patient.bloodType ||
        ""
      )
        .toLowerCase()
        .includes(normalizedSearch)
    );
  });

  // Dashboard statistics.
  const malePatients = patients.filter(
    (patient) =>
      (patient.gender || "").toLowerCase() === "male"
  ).length;

  const femalePatients = patients.filter(
    (patient) =>
      (patient.gender || "").toLowerCase() === "female"
  ).length;

  return (
    <div className="patient-page">

      {/* Page Heading */}
      <div className="patient-page-heading">
        <div>
          <span className="patient-eyebrow">
            HOSPITAL MANAGEMENT / PATIENTS
          </span>

          <h1>Patient Management</h1>

          <p>
            Register, manage and view all hospital patients.
          </p>
        </div>

        <button
          type="button"
          className="add-patient-btn"
          onClick={openAddModal}
        >
          <UserPlus size={19} />
          Add New Patient
        </button>
      </div>

      {/* Statistics */}
      <div className="patient-stats-grid">

        <div className="patient-stat-card">
          <div className="patient-stat-icon blue">
            <Users size={24} />
          </div>

          <div>
            <span>Total Patients</span>
            <h2>{patients.length}</h2>
            <small>Registered patients</small>
          </div>
        </div>

        <div className="patient-stat-card">
          <div className="patient-stat-icon purple">
            <Mars size={24} />
          </div>

          <div>
            <span>Male Patients</span>
            <h2>{malePatients}</h2>
            <small>Male registrations</small>
          </div>
        </div>

        <div className="patient-stat-card">
          <div className="patient-stat-icon pink">
            <Venus size={24} />
          </div>

          <div>
            <span>Female Patients</span>
            <h2>{femalePatients}</h2>
            <small>Female registrations</small>
          </div>
        </div>

        <div className="patient-stat-card">
          <div className="patient-stat-icon green">
            <ClipboardList size={24} />
          </div>

          <div>
            <span>Records</span>
            <h2>{patients.length}</h2>
            <small>Total saved records</small>
          </div>
        </div>

      </div>

      {/* Patient Table */}
      <div className="patient-table-panel">

        <div className="patient-table-heading">
          <div>
            <h3>All Patients</h3>
            <p>View and manage patient information</p>
          </div>

          <div className="patient-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search name, ID, phone or blood group..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="patient-table-wrapper">
          <table className="patient-table">

            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Patient ID</th>
                <th>Age / Gender</th>
                <th>Blood Group</th>
                <th>Contact</th>
                <th>Registration Date & Time</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="patient-empty">
                      <Users size={42} />

                      <h3>No Patients Found</h3>

                      <p>
                        {search
                          ? "Try another search."
                          : "Register your first patient to get started."}
                      </p>

                      {!search && (
                        <button
                          type="button"
                          onClick={openAddModal}
                        >
                          Add Patient
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPatients.map((patient, index) => (
                  <tr key={patient.id || index}>

                    <td>
                      <div className="patient-name-cell">
                        <div className="patient-avatar-large">
                          {(patient.name || "P")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {patient.name || "Unknown"}
                          </strong>
                          <small>Hospital Patient</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="patient-id">
                        {patient.id || "—"}
                      </span>
                    </td>

                    <td>
                      <div className="patient-age-gender">
                        <strong>
                          {patient.age || "—"} Years
                        </strong>
                        <span>
                          {patient.gender || "—"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span className="patient-blood-group">
                        <Droplets size={14} />
                        {patient.bloodGroup ||
                          patient.bloodType ||
                          "Not provided"}
                      </span>
                    </td>

                    <td>
                      <div className="patient-contact">
                        <span>
                          <Phone size={13} />
                          {patient.phone || "Not provided"}
                        </span>

                        <span>
                          <Mail size={13} />
                          {patient.email || "Not provided"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="patient-registration-details">
                        <span>
                          <CalendarDays size={13} />
                          {formatRegistrationDate(patient)}
                        </span>

                        <span>
                          <Clock size={13} />
                          {getRegistrationTime(patient)}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="patient-address">
                        <MapPin size={14} />
                        {patient.address || "Not provided"}
                      </div>
                    </td>

                    <td>
                      <div className="patient-actions">

                        <button
                          type="button"
                          className="patient-edit-btn"
                          title="Edit patient"
                          onClick={() => openEditModal(patient)}
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          type="button"
                          className="patient-delete-btn"
                          title="Delete patient"
                          onClick={() => deletePatient(patient.id)}
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        <div className="patient-table-footer">
          Showing {filteredPatients.length} of {patients.length} patients
        </div>

      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="patient-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="patient-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="patient-modal-heading">

              <div className="patient-modal-icon">
                <User size={23} />
              </div>

              <div>
                <h2>
                  {editId !== null
                    ? "Edit Patient"
                    : "Register New Patient"}
                </h2>

                <p>
                  Enter the patient's personal information.
                </p>
              </div>

              <button
                type="button"
                className="patient-close-btn"
                onClick={closeModal}
                aria-label="Close form"
              >
                <X size={21} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="patient-form-grid">

                <div className="patient-form-group full">
                  <label>Patient Full Name *</label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter patient name"
                    required
                  />
                </div>

                <div className="patient-form-group">
                  <label>Age *</label>

                  <input
                    name="age"
                    type="number"
                    min="0"
                    max="120"
                    step="1"
                    value={form.age}
                    onChange={handleChange}
                    placeholder="Enter age"
                    required
                  />
                </div>

                <div className="patient-form-group">
                  <label>Gender *</label>

                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="patient-form-group">
                  <label>Blood Group</label>

                  <select
                    name="bloodGroup"
                    value={form.bloodGroup}
                    onChange={handleChange}
                  >
                    <option value="">
                      Select Blood Group
                    </option>

                    {BLOOD_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}

                  </select>
                </div>

                <div className="patient-form-group">
                  <label>Phone Number *</label>

                  <input
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength="10"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        phone: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10),
                      }))
                    }
                    placeholder="10-digit phone number"
                    required
                  />
                </div>

                <div className="patient-form-group">
                  <label>Email Address</label>

                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="patient@email.com"
                  />
                </div>

                <div className="patient-form-group full">
                  <label>Address</label>

                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter patient address"
                    rows="3"
                  />
                </div>

                {!editId && (
                  <div className="patient-registration-note full">
                    <CalendarDays size={16} />

                    <span>
                      Registration date and time will be recorded
                      automatically when you save the patient.
                    </span>
                  </div>
                )}

                {editId !== null && (
                  <div className="patient-registration-note full">
                    <Clock size={16} />

                    <span>
                      Original registration date and time will be
                      preserved.
                    </span>
                  </div>
                )}

              </div>

              <div className="patient-modal-actions">

                <button
                  type="button"
                  className="patient-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="patient-save-btn"
                >
                  <UserPlus size={17} />

                  {editId !== null
                    ? "Update Patient"
                    : "Save Patient"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default PatientRegistration;

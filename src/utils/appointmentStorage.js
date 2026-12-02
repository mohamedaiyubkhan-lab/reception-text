
const APPOINTMENT_KEY = "hospital_appointments";

const getAppointmentDate = (appointment) =>
  appointment?.appointmentDate ||
  appointment?.date ||
  appointment?.bookingDate ||
  "";

const getTokenNumber = (appointment) =>
  appointment?.tokenNumber || appointment?.token || "";

const getTokenSequence = (token) => {
  const match = String(token || "").match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
};

// Normalize status consistently across modules
export const normalizeAppointmentStatus = (appointment) => {
  const status =
    appointment?.status ??
    appointment?.appointmentStatus ??
    appointment?.bookingStatus ??
    "";

  return String(status).trim().toLowerCase() || "pending";
};

export const getAppointments = () => {
  try {
    const data = JSON.parse(
      localStorage.getItem(APPOINTMENT_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Unable to read appointments:", error);
    return [];
  }
};

// Generate the next token for the selected date
export const generateAppointmentToken = (
  appointments,
  date,
  excludeId = null
) => {
  const sameDateAppointments = appointments.filter((appointment) => {
    const sameDate = getAppointmentDate(appointment) === date;

    const notExcluded =
      excludeId === null ||
      String(appointment.id) !== String(excludeId);

    return sameDate && notExcluded;
  });

  const highestToken = sameDateAppointments.reduce(
    (highest, appointment) => {
      return Math.max(
        highest,
        getTokenSequence(getTokenNumber(appointment))
      );
    },
    0
  );

  return `T${String(highestToken + 1).padStart(3, "0")}`;
};

// Add missing tokens without changing existing tokens
export const normalizeAppointmentTokens = (appointments) => {
  if (!Array.isArray(appointments)) return [];

  const result = appointments.map((appointment) => ({
    ...appointment,
  }));

  const dates = [
    ...new Set(
      result.map(getAppointmentDate).filter(Boolean)
    ),
  ];

  dates.forEach((date) => {
    const dateAppointments = result.filter(
      (appointment) => getAppointmentDate(appointment) === date
    );

    let highestToken = dateAppointments.reduce(
      (highest, appointment) =>
        Math.max(
          highest,
          getTokenSequence(getTokenNumber(appointment))
        ),
      0
    );

    dateAppointments.forEach((appointment) => {
      const existingToken = getTokenNumber(appointment);

      if (existingToken) {
        appointment.tokenNumber = existingToken;
        appointment.token = existingToken;
      } else {
        highestToken += 1;

        const newToken = `T${String(highestToken).padStart(3, "0")}`;

        appointment.tokenNumber = newToken;
        appointment.token = newToken;
      }
    });
  });

  return result;
};

// Dispatch updates to all components listening in this browser tab
const notifyAppointmentUpdate = (appointments) => {
  window.dispatchEvent(
    new CustomEvent("appointments-updated", {
      detail: appointments,
    })
  );

  window.dispatchEvent(
    new CustomEvent("hospital-data-updated", {
      detail: appointments,
    })
  );
};

// Save appointments centrally
export const saveAppointments = (appointments) => {
  if (!Array.isArray(appointments)) {
    throw new Error("Appointments must be an array.");
  }

  const normalizedAppointments =
    normalizeAppointmentTokens(appointments);

  try {
    localStorage.setItem(
      APPOINTMENT_KEY,
      JSON.stringify(normalizedAppointments)
    );

    notifyAppointmentUpdate(normalizedAppointments);

    return normalizedAppointments;
  } catch (error) {
    console.error("Unable to save appointments:", error);
    throw error;
  }
};

// Add one appointment
export const saveAppointment = (appointment) => {
  if (!appointment || typeof appointment !== "object") {
    throw new Error("Invalid appointment data.");
  }

  const appointments = getAppointments();

  const saved = saveAppointments([
    appointment,
    ...appointments,
  ]);

  return saved;
};

// Update one appointment by ID
export const updateAppointment = (id, updates) => {
  const appointments = getAppointments();

  const updated = appointments.map((appointment) =>
    String(appointment.id) === String(id)
      ? {
        ...appointment,
        ...updates,
        updatedAt: new Date().toISOString(),
      }
      : appointment
  );

  return saveAppointments(updated);
};

// Delete one appointment by ID
export const deleteAppointment = (id) => {
  const appointments = getAppointments();

  const updated = appointments.filter(
    (appointment) => String(appointment.id) !== String(id)
  );

  return saveAppointments(updated);
};

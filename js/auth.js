window.SoRideAuth = {
  user: null,

  async api(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    const token = sessionStorage.getItem('sorideToken');

    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.error || 'Request failed');
      error.status = response.status;
      throw error;
    }

    return data;
  },

  async loadUser() {
    if (!sessionStorage.getItem('sorideToken')) {
      this.user = null;
      return null;
    }

    try {
      const student = await this.api('/students/me');

      // Match the field names used by the new profile interface.
      this.user = {
        id: String(student.student_id),
        student_id: String(student.student_id),
        fullName: `${student.first_name} ${student.last_name}`.trim(),
        email: student.email,
        phone: student.phone,
        photo: student.picture_url
      };

      return this.user;
    } catch (error) {
      if (error.status === 401) {
        sessionStorage.removeItem('sorideToken');
        this.user = null;
        return null;
      }

      throw error;
    }
  },

  async requireMember() {
    const user = await this.loadUser();

    if (!user) {
      const next = location.pathname + location.search;
      location.assign('/login.html?next=' + encodeURIComponent(next));
      return false;
    }

    if (!user.phone) {
      location.assign('/profile.html');
      return false;
    }

    return true;
  }
};
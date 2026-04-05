document.getElementById("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const error = document.getElementById("error");
    const loginBtn = e.target.querySelector('button');

    if (username !== "" && password !== "") {
        // Premium UX: Add loading state
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<span class="spinner"></span> Logging in...';
        error.textContent = "";

        setTimeout(() => {
            // Redirect to dashboard
            window.location.href = "./src/index.html";
        }, 1200);
    } else {
        error.textContent = "Please enter both username and password";
    }
});

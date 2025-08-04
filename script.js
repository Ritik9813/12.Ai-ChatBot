let prompt = document.querySelector("#prompt");
let submitbtn = document.querySelector("#submit");
let chatContainer = document.querySelector(".chat-container");
let imagebtn = document.querySelector("#image");
let image = document.querySelector("#image img");
let imageinput = document.querySelector("#image input");
let audio = new Audio(); // Audio element for playing songs

// Google API Keys (Replace with your keys)
const GOOGLE_SEARCH_API_KEY = "Api key";
const GOOGLE_SEARCH_CX = 'serach id';
const YOUTUBE_API_KEY = "Api key";
const GOOGLE_MAPS_API_KEY = "Api key";
const GEMINI_API_KEY = "Api key";

const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

let user = {
    message: null,
    file: {
        mime_type: null,
        data: null
    }
};

// Extract command from user input
function extractCommand(message) {
    if (message.startsWith("search ")) return { type: "search", query: message.replace("search ", "") };
    if (message.startsWith("play ")) return { type: "play", query: message.replace("play ", "") };
    if (message.startsWith("where is ")) return { type: "location", query: message.replace("where is ", "") };
    return { type: "chat", query: message };
}

// Function to search Google
async function searchGoogle(query) {
    let searchUrl = `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(query)}&key=${GOOGLE_SEARCH_API_KEY}&cx=${GOOGLE_SEARCH_CX}`;
    let response = await fetch(searchUrl);
    let data = await response.json();
    return data.items ? data.items[0].snippet : "No results found.";
}

// Function to play YouTube song
async function playYouTubeSong(songName) {
    let searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(songName)}&type=video&key=${YOUTUBE_API_KEY}`;
    let response = await fetch(searchUrl);
    let data = await response.json();
    
    if (data.items && data.items.length > 0) {
        let videoId = data.items[0].id.videoId;
        let videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        window.open(videoUrl, "_blank"); // Open YouTube song in a new tab
    } else {
        alert("Song not found on YouTube.");
    }
}

// Function to get location data from Google Maps
async function getLocationData(place) {
    let mapsUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(place)}&key=${GOOGLE_MAPS_API_KEY}`;
    let response = await fetch(mapsUrl);
    let data = await response.json();
    
    if (data.results && data.results.length > 0) {
        return `Location: ${data.results[0].formatted_address}`;
    } else {
        return "Location not found.";
    }
}

// Function to generate AI response
async function generateResponse(aiChatBox) {
    let text = aiChatBox.querySelector(".ai-chat-area");
    let command = extractCommand(user.message);

    if (command.type === "search") {
        text.innerHTML = "Searching...";
        let searchResult = await searchGoogle(command.query);
        text.innerHTML = searchResult;
        return;
    } 
    
    if (command.type === "play") {
        text.innerHTML = `Playing **${command.query}** on YouTube...`;
        playYouTubeSong(command.query);
        return;
    }
    
    if (command.type === "location") {
        text.innerHTML = "Fetching location...";
        let locationInfo = await getLocationData(command.query);
        text.innerHTML = locationInfo;
        return;
    }

    let requestOptions = {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            "contents": [
                {
                    "parts": [{ text: user.message }, (user.file.data ? [{ inline_data: user.file }] : [])]
                }
            ]
        })
    };

    try {
        let response = await fetch(GEMINI_API_URL, requestOptions);
        let data = await response.json();
        let apiResponse = data.candidates[0].content.parts[0].text.replace(/\*\*(.*?)\*\*/g, "$1").trim();
        text.innerHTML = apiResponse;
    } catch (error) {
        console.log(error);
    } finally {
        chatContainer.scrollTo({ top: chatContainer.scrollHeight, behavior: "smooth" });
        image.src = `img.svg`;
        image.classList.remove("choose");
        user.file = {};
    }
}

// Function to create chat box
function createChatBox(html, classes) {
    let div = document.createElement("div");
    div.innerHTML = html;
    div.classList.add(classes);
    return div;
}

// Function to handle chat response
function handleChatResponse(userMessage) {
    user.message = userMessage;
    let html = `<img src="user.png" alt="" id="userImage" width="8%">
    <div class="user-chat-area">
    ${user.message}
    ${user.file.data ? `<img src="data:${user.file.mime_type};base64,${user.file.data}" class="chooseimg" />` : ""}
    </div>`;
    prompt.value = "";
    let userChatBox = createChatBox(html, "user-chat-box");
    chatContainer.appendChild(userChatBox);

    chatContainer.scrollTo({ top: chatContainer.scrollHeight, behavior: "smooth" });

    setTimeout(() => {
        let html = `<img src="ai.png" alt="" id="aiImage" width="10%">
        <div class="ai-chat-area">
        <img src="loading.webp" alt="" class="load" width="50px">
        </div>`;
        let aiChatBox = createChatBox(html, "ai-chat-box");
        chatContainer.appendChild(aiChatBox);
        generateResponse(aiChatBox);
    }, 600);
}

// Event listeners for chat and file upload
prompt.addEventListener("keydown", (e) => {
    if (e.key == "Enter") {
        handleChatResponse(prompt.value);
    }
});

submitbtn.addEventListener("click", () => {
    handleChatResponse(prompt.value);
});

imageinput.addEventListener("change", () => {
    const file = imageinput.files[0];
    if (!file) return;
    let reader = new FileReader();
    reader.onload = (e) => {
        let base64string = e.target.result.split(",")[1];
        user.file = {
            mime_type: file.type,
            data: base64string
        };
        image.src = `data:${user.file.mime_type};base64,${user.file.data}`;
        image.classList.add("choose");
    };
    reader.readAsDataURL(file);
});

imagebtn.addEventListener("click", () => {
    imagebtn.querySelector("input").click();
});

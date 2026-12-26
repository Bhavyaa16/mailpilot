import { useState } from "react";
import api, { API_URL } from "./services/api";


function Signup(){
    const [name,setName]=useState("");
    const [email,setEmail]=useState("");
    const [pass,setPass]=useState("");
    const handleEmailChange=(e)=>{
        setEmail(e.target.value);
    }
    const handleNameChange=(e)=>{
        setName(e.target.value);
    }
    const handlePassChange=(e)=>{
        setPass(e.target.value);
    }
    const handleSignup= async ()=>{
        if(!name||!email||!pass){
            alert("Please fill all the fields");
            return;
        }
        if(!email.includes("@")){
            alert("Invalid Email")
            return 
        }
        if(pass.length<8){
            alert("Password too Small")
            return 
        }
        
        try {
            const response=await api.post("/register",
                {
                    name,email,pass
                }

            )
            localStorage.setItem("user", JSON.stringify(response.data.user));
            window.location.href = "/dashboard";
            return;
            
        } catch (error) {
            alert(
                error.response?.data?.message || "Could not reach the server."
            );
            
        }
        setName("")
        setEmail("")
        setPass("")
    }
    
    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-md flex-col rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl shadow-black/20">
                <h1 className="text-3xl font-semibold">Sign Up</h1>
                <p className="mt-2 text-sm text-slate-400">Create your account to start classifying emails.</p>

                <button
                    onClick={() => {
                        window.location.href =`${API_URL}/auth/google`;
                    }}
                    className="mt-6 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium transition hover:bg-slate-700"
                >
                    Continue With Google
                </button>
                <p className="mt-2 text-xs text-slate-400">
                    Google sign-in is open to invited test users only.
                </p>

                <div className="mt-6 space-y-4">
                    <div>
                        <label className="mb-1 block text-sm text-slate-300">Name</label>
                        <input
                            placeholder="Enter your name"
                            value={name}
                            type="text"
                            onChange={handleNameChange}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none ring-0 placeholder:text-slate-500"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm text-slate-300">Email</label>
                        <input
                            placeholder="Enter your email"
                            value={email}
                            type="email"
                            onChange={handleEmailChange}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none ring-0 placeholder:text-slate-500"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm text-slate-300">Password</label>
                        <input
                            placeholder="Enter your password"
                            value={pass}
                            type="password"
                            onChange={handlePassChange}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none ring-0 placeholder:text-slate-500"
                        />
                    </div>
                </div>

                <button onClick={handleSignup} className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium transition hover:bg-blue-500">
                    Signup
                </button>
                <p className="mt-4 text-sm text-slate-400">
                    <a href="/signin" className="text-blue-400 hover:text-blue-300">Already have an account?</a>
                </p>
            </div>
        </div>
    )
}
export default Signup;
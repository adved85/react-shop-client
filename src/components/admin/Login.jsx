import Layout from '../common/Layout';
import { useForm } from "react-hook-form";
// import { env } from '../../config/env';
import { login } from '../../api/adminAuth';
import { useNavigate } from "react-router";
import { useAdmin } from "../context/AdminContext";

import { useState, useEffect, useRef } from "react";

import SpinnerGrow from '../common/SpinnerGrow';
import { setAdminStorage } from '../../utils/adminStorage';

const Login = () => {

    const { register, handleSubmit, formState: { errors } } = useForm();

    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();
    const { login: setAdminSession } = useAdmin();

    const controllerRef = useRef(null);

    const handleLogin = async (data) => {
        setIsLoading(true);

        controllerRef.current = new AbortController();
        try {
            const responseData = await login(data, {signal: controllerRef.current.signal});

            const { token, user: { email, name, id, system_role } } = responseData;

            const adminData = {
                token,
                email,
                name,
                id,
                system_role,
            };

            setAdminStorage(adminData); // localStorage -> setItem
            setAdminSession(adminData); // context -> setAdmin
            navigate("/admin/dashboard");

        } catch {
            // Intentionally empty: client.js already showed the toast and logged a safe summary.
            // Don't log `error` here — error.config.data contains the password.          
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => () => controllerRef.current?.abort(), []);

    const isInvalid = (field) => {
        return errors[field] ? "is-invalid" : "";
    };

    // used for debug
    // console.log(errors); 
    // console.log(env);


    return (
        <Layout>
            <div className="container">

                <div className="row justify-content-center my-5">
                    <div className="col-md-5">
                        <div className="card shadow border-0">

                            <div className="card-body p-4" style={{'minHeight' : '310px'}}>
                                <h3>Admin Login / admin@admin.com / password</h3>

                                {isLoading ?
                                    <SpinnerGrow/>
                                    :
                                    <form onSubmit={(event) => handleSubmit(handleLogin)(event)}>
                                        <div className="mb-3">
                                            <label htmlFor="email" className="form-label">Email address</label>
                                            <input
                                                {...register("email", {
                                                    required: "The email field is required",
                                                    pattern: {
                                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                                        message: "Invalid email address"
                                                    }
                                                })}
                                                className={`form-control ${isInvalid("email")}`}
                                                type="email" id="email" name="email" placeholder="admin@pure-wear.com" />

                                            {errors.email && <p className="text-danger">{errors?.email.message}</p>}
                                        </div>

                                        <div className="mb-3">
                                            <label htmlFor="pass" className="form-label">Password</label>
                                            <input
                                                {
                                                ...register("password", {
                                                    required: "The password field is required",
                                                })
                                                }
                                                className={`form-control ${isInvalid("password")}`}
                                                type="password" id="pass" name="password" placeholder="Password" />
                                            {errors.password && <p className="text-danger">{errors?.password.message}</p>}
                                        </div>

                                        <div className="col-auto">
                                            {/* <button type="submit" className="btn btn-primary mb-3" onClick={handleLogin}>Login</button> */}
                                            <button type="submit" className="btn btn-primary mb-3">Login</button>
                                        </div>
                                    </form>
                                }
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}

export default Login

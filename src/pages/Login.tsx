import AuthForm from "@/components/AuthForm";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground">Gemello Digitale</h1>
          <p className="text-muted-foreground mt-2">La tua eredità digitale</p>
        </div>
        <AuthForm onSuccess={() => navigate("/home")} />
      </div>
    </div>
  );
};

export default Login;

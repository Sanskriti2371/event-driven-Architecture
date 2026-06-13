"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, User, CheckCircle, XCircle, Sparkles, AlertCircle, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [insights, setInsights] = useState("");
  const [insightsLoading, setInsightsLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin");
      const data = await res.json();
      if (data.users) {
        setUsers(data.users);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const selectUser = async (email: string) => {
    setLoading(true);
    setInsights("");
    try {
      const res = await fetch(`/api/admin?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (data.user) {
        setSelectedUser(data.user);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const generateInsights = async (email: string) => {
    setInsightsLoading(true);
    setInsights("");
    try {
      const res = await fetch("/api/admin/ai-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.summary) {
        setInsights(data.summary);
      } else if (data.error) {
        setInsights(`Error: ${data.error}. Make sure GEMINI_API_KEY is added to .env.`);
      }
    } catch (e) {
      console.error(e);
      setInsights("Failed to fetch insights.");
    }
    setInsightsLoading(false);
  };

  const toggleSubscription = async (email: string, currentStatus: boolean) => {
    try {
      await fetch("/api/admin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, isSubscribed: !currentStatus }),
      });
      // Optimistically update
      setSelectedUser({ ...selectedUser, isSubscribed: !currentStatus });
      setUsers(users.map(u => u.email === email ? { ...u, isSubscribed: !currentStatus } : u));
    } catch (e) {
      console.error(e);
    }
  };

  const deleteTodo = async (todoId: string) => {
    try {
      await fetch("/api/admin", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ todoId }),
      });
      setSelectedUser({
        ...selectedUser,
        todos: selectedUser.todos.filter((t: any) => t.id !== todoId),
      });
    } catch (e) {
      console.error(e);
    }
  };

  if (selectedUser) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white p-8 font-sans">
        <div className="max-w-5xl mx-auto space-y-8">
          <Button variant="outline" className="text-black" onClick={() => setSelectedUser(null)}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Users
          </Button>

          <div className="flex flex-col md:flex-row gap-8">
            {/* User Profile Card */}
            <Card className="flex-1 bg-neutral-900 border-neutral-800 text-white shadow-xl shadow-purple-900/10">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <User className="w-6 h-6 text-purple-400" />
                  {selectedUser.email}
                </CardTitle>
                <CardDescription className="text-neutral-400">
                  User ID: {selectedUser.id}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-800 border border-neutral-700">
                  <div>
                    <p className="font-medium">Subscription Status</p>
                    <p className="text-sm text-neutral-400">
                      {selectedUser.isSubscribed ? "Premium Tier Active" : "Free Tier"}
                    </p>
                  </div>
                  <Button 
                    onClick={() => toggleSubscription(selectedUser.email, selectedUser.isSubscribed)}
                    variant={selectedUser.isSubscribed ? "destructive" : "default"}
                  >
                    {selectedUser.isSubscribed ? "Revoke Access" : "Upgrade to Pro"}
                  </Button>
                </div>

                {/* AI Insights Section */}
                <div className="p-1 rounded-xl bg-gradient-to-br from-purple-600 via-blue-600 to-teal-500">
                  <div className="bg-neutral-950 rounded-lg p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-yellow-400" />
                        AI User Insights
                      </h3>
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        className="bg-purple-600 hover:bg-purple-700 text-white border-0"
                        onClick={() => generateInsights(selectedUser.email)}
                        disabled={insightsLoading}
                      >
                        {insightsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate"}
                      </Button>
                    </div>
                    {insights ? (
                      <p className="text-sm text-neutral-300 leading-relaxed p-3 bg-neutral-900 rounded-md border border-neutral-800">
                        {insights}
                      </p>
                    ) : (
                      <p className="text-sm text-neutral-500 italic">Click generate to analyze this user's productivity via Google Gemini.</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* User Todos List */}
            <Card className="flex-1 bg-neutral-900 border-neutral-800 text-white">
              <CardHeader>
                <CardTitle>User Tasks ({selectedUser.todos.length})</CardTitle>
                <CardDescription className="text-neutral-400">Manage tasks created by this user.</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedUser.todos.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-8 text-neutral-500">
                    <AlertCircle className="w-8 h-8 mb-2 opacity-50" />
                    <p>No tasks found for this user.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {selectedUser.todos.map((todo: any) => (
                      <div key={todo.id} className="flex items-center justify-between p-3 rounded-md bg-neutral-800 border border-neutral-700 hover:border-neutral-600 transition-colors">
                        <div className="flex items-center gap-3">
                          {todo.completed ? (
                            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-neutral-500 shrink-0" />
                          )}
                          <span className={todo.completed ? "line-through text-neutral-500" : ""}>
                            {todo.title}
                          </span>
                        </div>
                        <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300 hover:bg-red-400/10" onClick={() => deleteTodo(todo.id)}>
                          Delete
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 text-transparent bg-clip-text">
              Admin Control Center
            </h1>
            <p className="text-neutral-400 mt-2">Manage your SaaS users, view their productivity, and handle subscriptions.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Input placeholder="Search users..." className="w-64 bg-neutral-900 border-neutral-800 text-white" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map((user) => (
              <div 
                key={user.id}
                onClick={() => selectUser(user.email)}
                className="group relative p-[1px] rounded-2xl bg-gradient-to-b from-neutral-800 to-neutral-900 hover:from-purple-500 hover:to-blue-500 transition-all duration-500 cursor-pointer overflow-hidden shadow-lg hover:shadow-purple-500/20"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative h-full bg-neutral-950 p-6 rounded-[15px] space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="p-3 bg-neutral-900 rounded-lg group-hover:bg-purple-500/20 transition-colors duration-300">
                      <User className="w-6 h-6 text-neutral-300 group-hover:text-purple-400 transition-colors" />
                    </div>
                    {user.isSubscribed ? (
                      <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        Pro
                      </span>
                    ) : (
                      <span className="px-3 py-1 text-xs font-medium rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                        Free
                      </span>
                    )}
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-lg truncate" title={user.email}>{user.email}</h3>
                    <p className="text-sm text-neutral-500 truncate mt-1">ID: {user.id}</p>
                  </div>

                  <div className="pt-4 mt-auto border-t border-neutral-800 flex items-center justify-between text-sm">
                    <span className="text-neutral-400">Total Tasks</span>
                    <span className="font-bold text-white bg-neutral-800 px-2 py-0.5 rounded">{user._count?.todos || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
